# Thursday: a pre-release environment at thurs.thealliance.org that runs
# any branch on fixture data, with PostgreSQL on its own host. Nothing here
# reaches staging's or production's databases, buckets or parameters, since any
# branch's code runs on it.

resource "aws_security_group" "thursday" {
  name        = "alliance_thursday"
  description = "Thursday host: web and SSH only. Neither RDS security group admits it."
  vpc_id      = module.vpc.vpc_id

  ingress {
    description = "http access"
    from_port   = 80
    to_port     = 80
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  ingress {
    description = "https access"
    from_port   = 443
    to_port     = 443
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  ingress {
    description = "ssh access"
    from_port   = 22
    to_port     = 22
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  egress {
    from_port   = 0
    to_port     = 0
    protocol    = -1
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = {
    Name        = "alliance_thursday"
    Environment = "thursday"
  }
}

resource "aws_iam_role" "ec2_role_thursday" {
  name               = "alliance-ec2-role-thursday"
  assume_role_policy = data.aws_iam_policy_document.ec2_assume.json
}

resource "aws_iam_instance_profile" "ec2_profile_thursday" {
  name = "alliance-ec2-profile-thursday"
  role = aws_iam_role.ec2_role_thursday.name
}

# Amazon's latest Amazon Linux 2023, which deploy/thursday/provision.sh is
# written for. ignore_changes below keeps a newer release from replacing the
# host.
data "aws_ssm_parameter" "al2023_ami" {
  name = "/aws/service/ami-amazon-linux-latest/al2023-ami-kernel-default-x86_64"
}

resource "aws_instance" "app_server_thursday" {
  ami                         = nonsensitive(data.aws_ssm_parameter.al2023_ami.value)
  instance_type               = "t3a.medium"
  subnet_id                   = module.vpc.public_subnets[0]
  vpc_security_group_ids      = [aws_security_group.thursday.id]
  iam_instance_profile        = aws_iam_instance_profile.ec2_profile_thursday.name
  associate_public_ip_address = true
  key_name                    = "ssh-key"

  root_block_device {
    volume_type           = "gp3"
    volume_size           = 30
    delete_on_termination = true
    tags = {
      Name = "AllianceThursdayServerRoot"
    }
  }

  tags = {
    Name        = "AllianceThursdayServerInstance"
    Environment = "thursday"
  }

  lifecycle {
    ignore_changes = [ami, associate_public_ip_address]
  }
}

resource "aws_eip" "app_eip_thursday" {
  instance = aws_instance.app_server_thursday.id
  vpc      = true

  tags = {
    Name        = "AllianceThursdayEIP"
    Environment = "thursday"
  }
}

resource "random_id" "thursday_bucket_suffix" {
  byte_length = 4
}

resource "aws_s3_bucket" "thursday_assets" {
  bucket        = "alliance-assets-thursday-${random_id.thursday_bucket_suffix.hex}"
  force_destroy = true

  tags = {
    Name        = "alliance-thursday-assets"
    Environment = "thursday"
  }
}

resource "aws_s3_bucket_public_access_block" "thursday_assets" {
  bucket                  = aws_s3_bucket.thursday_assets.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_iam_role_policy" "ec2_thursday" {
  name = "ec2-thursday"
  role = aws_iam_role.ec2_role_thursday.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid      = "Assets"
        Action   = ["s3:GetObject", "s3:PutObject", "s3:ListBucket", "s3:AbortMultipartUpload", "s3:DeleteObject"]
        Effect   = "Allow"
        Resource = [aws_s3_bucket.thursday_assets.arn, "${aws_s3_bucket.thursday_assets.arn}/*"]
      },
      {
        # The server's, the reseed's and nginx's login, each under its own path.
        Sid    = "Parameters"
        Action = ["ssm:GetParametersByPath"]
        Effect = "Allow"
        Resource = flatten([for path in ["server", "seed", "access"] : [
          "${local.ssm_parameter_arn}/alliance/thursday/${path}",
          "${local.ssm_parameter_arn}/alliance/thursday/${path}/*",
        ]])
      },
    ]
  })
}

# deploy-thursday.yaml's record of the branch thursday tracks.
resource "aws_iam_role_policy" "ci_thursday_tracked_branch" {
  name = "ci-thursday-tracked-branch"
  role = aws_iam_role.ci["thursday"].id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Action   = ["ssm:GetParameter", "ssm:PutParameter"]
      Effect   = "Allow"
      Resource = ["${local.ssm_parameter_arn}/alliance/thursday/deploy/TRACKED_BRANCH"]
    }]
  })
}

output "thursday_instance_id" {
  description = "ID of thursday's EC2 instance, for THURSDAY_INSTANCE_ID in .github/ci.env"
  value       = aws_instance.app_server_thursday.id
}

output "thursday_server_ip" {
  description = "Public IP (EIP) of thursday's EC2 instance, for its DNS records"
  value       = aws_eip.app_eip_thursday.public_ip
}

output "thursday_assets_bucket_name" {
  description = "S3 bucket for thursday's uploads, for /alliance/thursday/server/ASSETS_BUCKET"
  value       = aws_s3_bucket.thursday_assets.bucket
}
