# CloudFront: TLS for the public name, HTTP/3, security headers, long caching for Next's
# hashed static assets. Everything else passes through uncached with all viewer headers and
# cookies. The secret origin header lets the app refuse traffic that skipped CloudFront
# (src/proxy.ts). Within the always-free tier (1 TB, 10M requests a month).
# While hibernated (var.hibernate) every path goes to the private `paused` bucket instead: a frozen
# copy of the landing and privacy pages, and paused.html for everything else (hibernate-site.sh).

resource "random_password" "origin_verify" {
  length  = 48
  special = false
}

data "aws_cloudfront_cache_policy" "disabled" {
  name = "Managed-CachingDisabled"
}

data "aws_cloudfront_cache_policy" "optimized" {
  name = "Managed-CachingOptimized"
}

# API Gateway needs its own Host header, so forward everything except Host.
data "aws_cloudfront_origin_request_policy" "all_viewer_except_host" {
  name = "Managed-AllViewerExceptHostHeader"
}

resource "aws_cloudfront_response_headers_policy" "security" {
  name = "${local.name}-security"
  security_headers_config {
    strict_transport_security {
      access_control_max_age_sec = 63072000
      include_subdomains         = true
      override                   = true
    }
    content_type_options {
      override = true
    }
    frame_options {
      frame_option = "DENY"
      override     = true
    }
    referrer_policy {
      referrer_policy = "strict-origin-when-cross-origin"
      override        = true
    }
  }
}

locals {
  api_origin_domain = replace(aws_apigatewayv2_api.main.api_endpoint, "https://", "")
  origin            = var.hibernate ? "paused" : "api"
}

# ── The frozen site for hibernation. Exists all the time (a few cents), so hibernating only
# switches the origin. Private: only this distribution may read it (origin access control).

resource "aws_s3_bucket" "paused" {
  bucket        = "${local.name}-paused-${local.account_id}"
  force_destroy = true
}

resource "aws_s3_bucket_public_access_block" "paused" {
  bucket                  = aws_s3_bucket.paused.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_s3_bucket_ownership_controls" "paused" {
  bucket = aws_s3_bucket.paused.id
  rule {
    object_ownership = "BucketOwnerEnforced"
  }
}

resource "aws_s3_bucket_policy" "paused" {
  bucket = aws_s3_bucket.paused.id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Sid       = "CloudFrontReadsThePausedSite"
      Effect    = "Allow"
      Principal = { Service = "cloudfront.amazonaws.com" }
      Action    = "s3:GetObject"
      Resource  = "${aws_s3_bucket.paused.arn}/*"
      Condition = { StringEquals = { "AWS:SourceArn" = aws_cloudfront_distribution.main.arn } }
    }]
  })
  depends_on = [aws_s3_bucket_public_access_block.paused]
}

resource "aws_cloudfront_origin_access_control" "paused" {
  name                              = "${local.name}-paused"
  origin_access_control_origin_type = "s3"
  signing_behavior                  = "always"
  signing_protocol                  = "sigv4"
}

resource "aws_cloudfront_distribution" "main" {
  enabled         = true
  is_ipv6_enabled = true
  http_version    = "http2and3"
  price_class     = "PriceClass_100"
  aliases         = [var.domain]
  comment         = var.product_name
  # Only S3 needs it: the app answers / itself.
  default_root_object = var.hibernate ? "index.html" : null

  origin {
    origin_id   = "api"
    domain_name = local.api_origin_domain
    custom_origin_config {
      http_port                = 80
      https_port               = 443
      origin_protocol_policy   = "https-only"
      origin_ssl_protocols     = ["TLSv1.2"]
      origin_read_timeout      = 30
      origin_keepalive_timeout = 5
    }
    custom_header {
      name  = "x-origin-verify"
      value = random_password.origin_verify.result
    }
  }

  origin {
    origin_id                = "paused"
    domain_name              = aws_s3_bucket.paused.bucket_regional_domain_name
    origin_access_control_id = aws_cloudfront_origin_access_control.paused.id
  }

  default_cache_behavior {
    target_origin_id           = local.origin
    viewer_protocol_policy     = "redirect-to-https"
    allowed_methods            = var.hibernate ? ["GET", "HEAD"] : ["GET", "HEAD", "OPTIONS", "PUT", "POST", "PATCH", "DELETE"]
    cached_methods             = ["GET", "HEAD"]
    compress                   = true
    cache_policy_id            = var.hibernate ? data.aws_cloudfront_cache_policy.optimized.id : data.aws_cloudfront_cache_policy.disabled.id
    origin_request_policy_id   = var.hibernate ? null : data.aws_cloudfront_origin_request_policy.all_viewer_except_host.id
    response_headers_policy_id = aws_cloudfront_response_headers_policy.security.id
  }

  # Content-hashed build assets: cache at the edge for as long as Next says (a year, immutable).
  ordered_cache_behavior {
    path_pattern               = "/_next/static/*"
    target_origin_id           = local.origin
    viewer_protocol_policy     = "redirect-to-https"
    allowed_methods            = ["GET", "HEAD"]
    cached_methods             = ["GET", "HEAD"]
    compress                   = true
    cache_policy_id            = data.aws_cloudfront_cache_policy.optimized.id
    response_headers_policy_id = aws_cloudfront_response_headers_policy.security.id
  }

  # Hibernated: any path the frozen site doesn't have (S3 answers 403 without list access) shows
  # the paused page, as 503 so nothing treats it as the page itself.
  dynamic "custom_error_response" {
    for_each = var.hibernate ? [403, 404] : []
    content {
      error_code            = custom_error_response.value
      response_code         = 503
      response_page_path    = "/paused.html"
      error_caching_min_ttl = 300
    }
  }

  restrictions {
    geo_restriction {
      restriction_type = "none"
    }
  }

  viewer_certificate {
    acm_certificate_arn      = aws_acm_certificate_validation.main.certificate_arn
    ssl_support_method       = "sni-only"
    minimum_protocol_version = "TLSv1.2_2021"
  }
}
