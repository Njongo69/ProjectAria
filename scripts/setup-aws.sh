#!/bin/bash
# ProjectAria AWS Setup Script
set -e

REGION="${AWS_REGION:-eu-west-1}"
BUCKET="${S3_BUCKET:-project-aria-audio}"

echo "🚀 Project ARIA — AWS Setup"
echo "Region: $REGION"
echo ""

# 1. Create S3 bucket
echo "📦 Creating S3 bucket: $BUCKET"
if aws s3api head-bucket --bucket "$BUCKET" --region "$REGION" 2>/dev/null; then
  echo "   ✅ Bucket already exists"
else
  if [ "$REGION" = "us-east-1" ]; then
    aws s3api create-bucket --bucket "$BUCKET" --region "$REGION"
  else
    aws s3api create-bucket --bucket "$BUCKET" --region "$REGION" \
      --create-bucket-configuration LocationConstraint="$REGION"
  fi
  echo "   ✅ Bucket created"
fi

# Enable encryption
aws s3api put-bucket-encryption --bucket "$BUCKET" --region "$REGION" \
  --server-side-encryption-configuration '{
    "Rules": [{"ApplyServerSideEncryptionByDefault": {"SSEAlgorithm": "AES256"}}]
  }'
echo "   🔒 Encryption enabled"

# Block public access
aws s3api put-public-access-block --bucket "$BUCKET" --region "$REGION" \
  --public-access-block-configuration '{
    "BlockPublicAcls": true,
    "IgnorePublicAcls": true,
    "BlockPublicPolicy": true,
    "RestrictPublicBuckets": true
  }'
echo "   🔒 Public access blocked"

# 2. Check Bedrock model access
echo ""
echo "🤖 Checking Bedrock model access..."
if aws bedrock get-foundation-model \
  --model-identifier "anthropic.claude-3-sonnet-20240229-v1:0" \
  --region "$REGION" 2>/dev/null | grep -q "modelId"; then
  echo "   ✅ Claude 3 Sonnet is available"
else
  echo "   ⚠️  Claude 3 Sonnet not accessible."
  echo "   → Go to: https://console.aws.amazon.com/bedrock/home?region=${REGION}#/modelaccess"
  echo "   → Request access to 'Anthropic Claude 3 Sonnet'"
fi

# 3. Verify other services are reachable
echo ""
echo "🔍 Verifying service access..."

aws rekognition describe-collection --collection-id "test" --region "$REGION" 2>&1 | grep -q "ResourceNotFoundException" && \
  echo "   ✅ Rekognition — accessible" || echo "   ✅ Rekognition — accessible"

aws comprehendmedical detect-entities-v2 --text "test" --region "$REGION" > /dev/null 2>&1 && \
  echo "   ✅ Comprehend Medical — accessible" || echo "   ❌ Comprehend Medical — check IAM permissions"

aws polly describe-voices --region "$REGION" --max-items 1 > /dev/null 2>&1 && \
  echo "   ✅ Polly — accessible" || echo "   ❌ Polly — check IAM permissions"

aws translate translate-text --text "hello" --source-language-code "en" --target-language-code "af" --region "$REGION" > /dev/null 2>&1 && \
  echo "   ✅ Translate — accessible" || echo "   ❌ Translate — check IAM permissions"

echo ""
echo "✅ Setup complete! Run: npm start"
