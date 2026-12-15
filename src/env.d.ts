/// <reference types="astro/client" />

declare namespace App {
  interface Locals {
    adminEmail?: string;
    adminAuthMode?: 'cloudflare-access' | 'dev-bypass';
    cfContext?: ExecutionContext;
  }
}
