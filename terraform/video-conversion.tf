# Converting uploaded videos to HLS with MediaConvert. An admin's browser posts
# the file to an environment's sources bucket, and the server starts a job that
# writes the HLS files to its assets bucket. common/src/deployed-config.ts
# commits the bucket, queue and role names. Thursday has none of this, since
# any branch's code runs on it.

locals {
  video_environments = {
    prod = {
      assets_arn = aws_s3_bucket.assets.arn
      origins = [
        "https://admin.thealliance.org",
        "https://admin.worldalliance.org",
      ]
    }
    staging = {
      assets_arn = aws_s3_bucket.staging_assets.arn
      origins = [
        "https://admin.staging.thealliance.org",
        "https://admin.staging.worldalliance.org",
      ]
    }
    dev = {
      assets_arn = aws_s3_bucket.dev_assets.arn
      origins    = ["http://localhost:*"]
    }
  }

  # What a server, or a developer's login, needs to convert videos.
  video_conversion_statements = {
    for name in keys(local.video_environments) : name => [
      {
        Sid    = "VideoSources"
        Effect = "Allow"
        Action = ["s3:GetObject", "s3:PutObject", "s3:DeleteObject", "s3:ListBucket"]
        Resource = [
          aws_s3_bucket.video_sources[name].arn,
          "${aws_s3_bucket.video_sources[name].arn}/*",
        ]
      },
      {
        Sid      = "StartVideoConversion"
        Effect   = "Allow"
        Action   = ["mediaconvert:CreateJob"]
        Resource = [aws_media_convert_queue.video[name].arn]
      },
      {
        # A job's ARN doesn't name its queue, so this reads every environment's
        # job details. They hold no credentials and no media.
        Sid      = "ReadVideoConversion"
        Effect   = "Allow"
        Action   = ["mediaconvert:GetJob"]
        Resource = ["arn:aws:mediaconvert:us-west-2:${local.sso_account}:jobs/*"]
      },
      {
        # Probe supports no resource-level permissions.
        Sid      = "ProbeVideoSources"
        Effect   = "Allow"
        Action   = ["mediaconvert:Probe"]
        Resource = ["*"]
      },
      {
        Sid       = "PassVideoConversionRole"
        Effect    = "Allow"
        Action    = ["iam:PassRole"]
        Resource  = [aws_iam_role.video_conversion[name].arn]
        Condition = { StringEquals = { "iam:PassedToService" = "mediaconvert.amazonaws.com" } }
      },
    ]
  }
}

resource "aws_s3_bucket" "video_sources" {
  for_each = local.video_environments

  bucket        = "alliance-video-sources-${each.key}-${local.sso_account}"
  force_destroy = true

  tags = {
    Name        = "alliance-video-sources-${each.key}"
    Environment = each.key
  }
}

resource "aws_s3_bucket_public_access_block" "video_sources" {
  for_each = aws_s3_bucket.video_sources

  bucket                  = each.value.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

# The server deletes a source once it is converted; this removes abandoned and
# failed ones. SOURCE_RETENTION_DAYS in the server matches it.
resource "aws_s3_bucket_lifecycle_configuration" "video_sources" {
  for_each = aws_s3_bucket.video_sources

  bucket = each.value.id

  rule {
    id     = "expire-sources"
    status = "Enabled"

    filter {}

    expiration {
      days = 7
    }
  }
}

resource "aws_s3_bucket_cors_configuration" "video_sources" {
  for_each = local.video_environments

  bucket = aws_s3_bucket.video_sources[each.key].id

  cors_rule {
    allowed_headers = ["*"]
    allowed_methods = ["POST"]
    allowed_origins = each.value.origins
    max_age_seconds = 3000
  }
}

resource "aws_media_convert_queue" "video" {
  for_each = local.video_environments

  name = "alliance-video-${each.key}"
}

# What MediaConvert itself may do during a job: read the source, write videos.
resource "aws_iam_role" "video_conversion" {
  for_each = local.video_environments

  name = "alliance-video-conversion-${each.key}"
  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect    = "Allow"
      Action    = "sts:AssumeRole"
      Principal = { Service = "mediaconvert.amazonaws.com" }
      Condition = {
        StringEquals = { "aws:SourceAccount" = local.sso_account }
        ArnLike      = { "aws:SourceArn" = aws_media_convert_queue.video[each.key].arn }
      }
    }]
  })
}

resource "aws_iam_role_policy" "video_conversion" {
  for_each = local.video_environments

  name = "video-conversion"
  role = aws_iam_role.video_conversion[each.key].id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid      = "ReadSource"
        Effect   = "Allow"
        Action   = ["s3:GetObject"]
        Resource = ["${aws_s3_bucket.video_sources[each.key].arn}/*"]
      },
      {
        Sid      = "WriteVideos"
        Effect   = "Allow"
        Action   = ["s3:PutObject"]
        Resource = ["${each.value.assets_arn}/videos/*"]
      },
    ]
  })
}

resource "aws_iam_role_policy" "server_video_conversion" {
  for_each = {
    prod    = aws_iam_role.ec2_role.id
    staging = aws_iam_role.ec2_role_staging.id
  }

  name = "video-conversion"
  role = each.value

  policy = jsonencode({
    Version   = "2012-10-17"
    Statement = local.video_conversion_statements[each.key]
  })
}
