#!/bin/bash
set -e

REGION="us-east-1"
ACCOUNT_ID="969578073301"
REPO_NAME="project-aria"
ECR_URI="$ACCOUNT_ID.dkr.ecr.$REGION.amazonaws.com/$REPO_NAME"

echo "🚀 Deploying Project ARIA to AWS"
echo ""

# 1. Create ECR repository
echo "📦 Step 1: Creating ECR repository..."
aws ecr create-repository --repository-name $REPO_NAME --region $REGION \
  --image-scanning-configuration scanOnPush=true 2>/dev/null || echo "   (already exists)"

# 2. Build and push Docker image
echo "🐳 Step 2: Building Docker image..."
docker build -t $REPO_NAME .

echo "📤 Step 3: Pushing to ECR..."
aws ecr get-login-password --region $REGION | docker login --username AWS --password-stdin $ECR_URI
docker tag $REPO_NAME:latest $ECR_URI:latest
docker push $ECR_URI:latest

# 3. Create IAM role for App Runner
echo "🔐 Step 4: Creating IAM role..."
TRUST_POLICY='{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Principal": {"Service": "tasks.apprunner.amazonaws.com"},
    "Action": "sts:AssumeRole"
  }]
}'

aws iam create-role --role-name ProjectAriaAppRunnerRole \
  --assume-role-policy-document "$TRUST_POLICY" 2>/dev/null || echo "   (role already exists)"

# Attach permissions
POLICY='{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Action": [
      "bedrock:InvokeModel",
      "rekognition:DetectLabels",
      "rekognition:DetectText",
      "polly:SynthesizeSpeech",
      "comprehendmedical:DetectEntitiesV2",
      "translate:TranslateText",
      "s3:PutObject",
      "s3:GetObject",
      "s3:DeleteObject"
    ],
    "Resource": "*"
  }]
}'

aws iam put-role-policy --role-name ProjectAriaAppRunnerRole \
  --policy-name ProjectAriaPermissions \
  --policy-document "$POLICY"

echo "   ✅ Role created with AI/ML permissions"

# Also need ECR access role for App Runner
ECR_TRUST='{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Principal": {"Service": "build.apprunner.amazonaws.com"},
    "Action": "sts:AssumeRole"
  }]
}'

aws iam create-role --role-name ProjectAriaECRAccessRole \
  --assume-role-policy-document "$ECR_TRUST" 2>/dev/null || echo "   (ECR role already exists)"

aws iam attach-role-policy --role-name ProjectAriaECRAccessRole \
  --policy-arn arn:aws:iam::aws:policy/service-role/AWSAppRunnerServicePolicyForECRAccess

echo "   ✅ ECR access role created"
echo ""
echo "⏳ Waiting 10s for IAM propagation..."
sleep 10

# 4. Deploy App Runner service
echo "🌐 Step 5: Deploying App Runner service..."
INSTANCE_ROLE_ARN="arn:aws:iam::$ACCOUNT_ID:role/ProjectAriaAppRunnerRole"
ECR_ROLE_ARN="arn:aws:iam::$ACCOUNT_ID:role/ProjectAriaECRAccessRole"

aws apprunner create-service --region $REGION \
  --service-name project-aria \
  --source-configuration "{
    \"AuthenticationConfiguration\": {\"AccessRoleArn\": \"$ECR_ROLE_ARN\"},
    \"AutoDeploymentsEnabled\": false,
    \"ImageRepository\": {
      \"ImageIdentifier\": \"$ECR_URI:latest\",
      \"ImageRepositoryType\": \"ECR\",
      \"ImageConfiguration\": {
        \"Port\": \"3000\",
        \"RuntimeEnvironmentVariables\": {
          \"AWS_REGION\": \"$REGION\",
          \"S3_BUCKET\": \"project-aria-audio\",
          \"BEDROCK_MODEL_ID\": \"amazon.nova-lite-v1:0\"
        }
      }
    }
  }" \
  --instance-configuration "{
    \"Cpu\": \"1024\",
    \"Memory\": \"2048\",
    \"InstanceRoleArn\": \"$INSTANCE_ROLE_ARN\"
  }"

echo ""
echo "✅ Deployment initiated!"
echo "⏳ App Runner will take 2-5 minutes to deploy."
echo ""
echo "Check status with:"
echo "  aws apprunner list-services --region $REGION"
echo ""
echo "Get the URL with:"
echo "  aws apprunner describe-service --service-arn \$(aws apprunner list-services --region $REGION --query 'ServiceSummaryList[?ServiceName==\`project-aria\`].ServiceArn' --output text) --region $REGION --query 'Service.ServiceUrl' --output text"
