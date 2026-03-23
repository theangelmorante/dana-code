#!/usr/bin/env node
import * as cdk from "aws-cdk-lib";
import { DanaStack } from "../lib/dana-stack";

const app = new cdk.App();

new DanaStack(app, "DanaStack", {
  env: {
    account: process.env.CDK_DEFAULT_ACCOUNT,
    region: process.env.CDK_DEFAULT_REGION ?? "us-east-1",
  },
  description: "DANA MVP — API, Cognito, RDS, SSM (placeholder Lambda)",
});

app.synth();
