# PostgreSQL 17 on RDS. Private subnets only, encrypted, TLS required, 7 days of point-in-time
# recovery. No RDS Proxy: the worker relies on LISTEN/NOTIFY, which needs a direct session.
# Hibernation (var.hibernate) deletes the instance with a final snapshot: a stopped instance starts
# again by itself after 7 days. Resuming recreates it from var.db_restore_snapshot under the same
# identifier, so its address, and with it DATABASE_URL, comes back unchanged.

resource "random_password" "db" {
  length  = 32
  special = false
}

resource "aws_db_subnet_group" "main" {
  name       = local.name
  subnet_ids = aws_subnet.db[*].id
}

resource "aws_db_parameter_group" "main" {
  name   = "${local.name}-pg17"
  family = "postgres17"

  parameter {
    name         = "rds.force_ssl"
    value        = "1"
    apply_method = "pending-reboot"
  }
  # Log statements slower than 1 s.
  parameter {
    name  = "log_min_duration_statement"
    value = "1000"
  }
  # Don't let a stuck transaction hold locks forever.
  parameter {
    name  = "idle_in_transaction_session_timeout"
    value = "60000"
  }
}

moved {
  from = aws_db_instance.main
  to   = aws_db_instance.main[0]
}

resource "aws_db_instance" "main" {
  count          = var.hibernate ? 0 : 1
  identifier     = local.name
  engine         = "postgres"
  engine_version = "17"
  instance_class = var.db_instance_class

  # A restored instance takes its database and user from the snapshot.
  snapshot_identifier = var.db_restore_snapshot
  db_name             = var.db_restore_snapshot == null ? var.db_name : null
  username            = var.db_restore_snapshot == null ? var.db_name : null
  password            = random_password.db.result
  port                = 5432

  allocated_storage     = var.db_storage_gb
  max_allocated_storage = var.db_max_storage_gb
  storage_type          = "gp3"
  storage_encrypted     = true

  multi_az               = var.db_multi_az
  db_subnet_group_name   = aws_db_subnet_group.main.name
  vpc_security_group_ids = [aws_security_group.db.id]
  publicly_accessible    = false
  parameter_group_name   = aws_db_parameter_group.main.name

  backup_retention_period    = var.db_backup_retention_days
  backup_window              = "07:00-07:30"
  maintenance_window         = "sun:08:00-sun:08:45"
  auto_minor_version_upgrade = true
  copy_tags_to_snapshot      = true
  deletion_protection        = var.db_deletion_protection
  skip_final_snapshot        = false
  final_snapshot_identifier  = coalesce(var.db_final_snapshot, "${local.name}-final")
  apply_immediately          = false

  lifecycle {
    # Minor versions are upgraded by RDS in the maintenance window. The snapshot only matters at
    # creation; changing it later must not replace the instance.
    ignore_changes = [engine_version, snapshot_identifier, db_name, username]
  }
}
