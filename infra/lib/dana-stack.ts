import * as cdk from "aws-cdk-lib";
import * as cognito from "aws-cdk-lib/aws-cognito";
import * as ec2 from "aws-cdk-lib/aws-ec2";
import * as lambda from "aws-cdk-lib/aws-lambda";
import * as logs from "aws-cdk-lib/aws-logs";
import * as rds from "aws-cdk-lib/aws-rds";
import * as ssm from "aws-cdk-lib/aws-ssm";
import * as apigwv2 from "aws-cdk-lib/aws-apigatewayv2";
import * as apigwv2Integrations from "aws-cdk-lib/aws-apigatewayv2-integrations";
import type { Construct } from "constructs";

/**
 * Cost-aware MVP stack: no NAT gateways (Lambda + RDS in public subnets).
 * Tighten security groups and move to private subnets + NAT before production.
 */
export class DanaStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    const dbUsername = "danaapp";

    const vpc = new ec2.Vpc(this, "DanaVpc", {
      maxAzs: 2,
      natGateways: 0,
      subnetConfiguration: [
        {
          name: "public",
          subnetType: ec2.SubnetType.PUBLIC,
        },
      ],
    });

    const dbSecurityGroup = new ec2.SecurityGroup(this, "RdsSg", {
      vpc,
      description: "DANA Postgres",
      allowAllOutbound: true,
    });

    const lambdaSecurityGroup = new ec2.SecurityGroup(this, "LambdaSg", {
      vpc,
      description: "DANA API Lambda",
      allowAllOutbound: true,
    });

    dbSecurityGroup.addIngressRule(
      lambdaSecurityGroup,
      ec2.Port.tcp(5432),
      "Lambda to Postgres",
    );

    const dbSubnetGroup = new rds.SubnetGroup(this, "DanaDbSubnetGroup", {
      vpc,
      description: "DANA public subnets (dev-style; use private+NAT for prod)",
      vpcSubnets: { subnetType: ec2.SubnetType.PUBLIC },
    });

    const dbCredentials = rds.Credentials.fromGeneratedSecret(dbUsername, {
      secretName: "dana/rds/credentials",
    });

    const database = new rds.DatabaseInstance(this, "DanaPostgres", {
      engine: rds.DatabaseInstanceEngine.postgres({
        version: rds.PostgresEngineVersion.VER_16,
      }),
      instanceType: ec2.InstanceType.of(
        ec2.InstanceClass.T4G,
        ec2.InstanceSize.MICRO,
      ),
      vpc,
      vpcSubnets: { subnetType: ec2.SubnetType.PUBLIC },
      subnetGroup: dbSubnetGroup,
      securityGroups: [dbSecurityGroup],
      credentials: dbCredentials,
      allocatedStorage: 20,
      maxAllocatedStorage: 100,
      publiclyAccessible: true,
      multiAz: false,
      removalPolicy: cdk.RemovalPolicy.SNAPSHOT,
      storageEncrypted: true,
      backupRetention: cdk.Duration.days(7),
    });

    const userPool = new cognito.UserPool(this, "DanaUserPool", {
      selfSignUpEnabled: true,
      signInAliases: { email: true },
      autoVerify: { email: true },
      passwordPolicy: {
        minLength: 8,
        requireLowercase: true,
        requireUppercase: true,
        requireDigits: true,
        requireSymbols: false,
      },
      removalPolicy: cdk.RemovalPolicy.RETAIN,
    });

    const userPoolClient = userPool.addClient("DanaWebClient", {
      authFlows: {
        userPassword: true,
        userSrp: true,
      },
      generateSecret: false,
    });

    const cognitoIssuer = `https://cognito-idp.${this.region}.amazonaws.com/${userPool.userPoolId}`;

    const dbUrlParam = new ssm.StringParameter(this, "DatabaseUrlParam", {
      parameterName: "/dana/database-url",
      description:
        "Update with postgresql:// URL after RDS is ready (see infra README)",
      stringValue:
        "postgresql://PLACEHOLDER:PLACEHOLDER@localhost:5432/dana?schema=public",
    });

    const placeholderFn = new lambda.Function(this, "DanaApiPlaceholder", {
      runtime: lambda.Runtime.NODEJS_20_X,
      handler: "index.handler",
      timeout: cdk.Duration.seconds(10),
      memorySize: 256,
      vpc,
      vpcSubnets: { subnetType: ec2.SubnetType.PUBLIC },
      securityGroups: [lambdaSecurityGroup],
      allowPublicSubnet: true,
      logRetention: logs.RetentionDays.ONE_WEEK,
      environment: {
        COGNITO_ISSUER: cognitoIssuer,
        COGNITO_CLIENT_ID: userPoolClient.userPoolClientId,
      },
      code: lambda.Code.fromInline(`
        exports.handler = async (event) => ({
          statusCode: 501,
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            message: 'Replace DanaApiPlaceholder with NestJS Lambda artifact (see infra/README.md).',
            path: event.rawPath || event.path,
          }),
        });
      `),
    });

    database.secret?.grantRead(placeholderFn);
    dbUrlParam.grantRead(placeholderFn);

    const httpApi = new apigwv2.HttpApi(this, "DanaHttpApi", {
      apiName: "dana-api",
      corsPreflight: {
        allowHeaders: ["Authorization", "Content-Type", "x-business-id"],
        allowMethods: [
          apigwv2.CorsHttpMethod.GET,
          apigwv2.CorsHttpMethod.POST,
          apigwv2.CorsHttpMethod.PATCH,
          apigwv2.CorsHttpMethod.PUT,
          apigwv2.CorsHttpMethod.DELETE,
          apigwv2.CorsHttpMethod.OPTIONS,
        ],
        allowOrigins: ["*"],
      },
    });

    const integration = new apigwv2Integrations.HttpLambdaIntegration(
      "DanaLambdaIntegration",
      placeholderFn,
    );

    httpApi.addRoutes({
      path: "/{proxy+}",
      methods: [apigwv2.HttpMethod.ANY],
      integration,
    });

    new cdk.CfnOutput(this, "HttpApiUrl", {
      value: httpApi.apiEndpoint,
      description: "HTTP API base URL (append /api/v1/... when Nest is deployed)",
    });
    new cdk.CfnOutput(this, "UserPoolId", {
      value: userPool.userPoolId,
    });
    new cdk.CfnOutput(this, "UserPoolClientId", {
      value: userPoolClient.userPoolClientId,
    });
    new cdk.CfnOutput(this, "CognitoIssuer", {
      value: cognitoIssuer,
    });
    new cdk.CfnOutput(this, "DatabaseEndpoint", {
      value: database.instanceEndpoint.hostname,
    });
    new cdk.CfnOutput(this, "DatabaseSecretArn", {
      value: database.secret?.secretArn ?? "",
    });
    new cdk.CfnOutput(this, "DatabaseUrlParameterName", {
      value: dbUrlParam.parameterName,
    });
  }
}
