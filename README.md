# email-router

A Cloudflare Email Worker for routing incoming emails using Cloudflare Email Routing.

## Overview

This repository contains the code for the `email-router` Cloudflare Email Worker. It processes incoming emails and attempts to forward them sequentially to addresses defined in the `FORWARD_ADDRESS` environment variable. The worker tries each address in order and stops at the first successful forward. If none succeed, the email is saved in `.eml` format to a Cloudflare R2 bucket (as defined by `DEADLETTER` binding).

## Features

- Receives and processes incoming emails via [Cloudflare Email Routing](https://www.cloudflare.com/developer-platform/products/email-routing/).
- Sequentially forwards emails to multiple addresses, stopping at the first success.
- Stores undeliverable emails in a Cloudflare R2 bucket for later review.

## Directory structure

```plain
/src         # Source code for the email router worker
README.md    # Project documentation
```

## Installation guide

1. **Ensure Cloudflare Email Routing is set up**
   - Go to desired Cloudflare zone > Email and setup Email Routing accordingly.
1. **Create an R2 bucket**
   - Go to Cloudflare dashboard and create a new R2 bucket for storage.
1. **Clone this repository**
   - Run the following to clone this repository locally:

      ```bash
      git clone https://github.com/azraftaohid/email-router
      ```

1. **Modify `wrangler.jsonc` file and set R2 binding**
   - Open the [wrangler.jsonc](./wrangler.jsonc) file.
   - Add R2 bucket binding under the `bindings` section as follows

      ```jsonc
       {
         "r2_buckets": [
           { "binding": "DEADLETTER", "bucket_name": "your-bucket-name" }
         ]
       }
       ```

1. **Set up environment variables**
   - Set appropriate values to environment variables in [wrangler.jsonc](./wrangler.jsonc) or via the Cloudflare dashboard later.
1. **Deploy to cloudflare**
   - Run `yarn deploy` to deploy this worker to Cloudflare.
1. **Set Email destination to this worker**
   - Go to desired Cloudflare zone > Email Routing, and in the routing rules section, point to this worker as destination.

## Configuration

Set the following environment variables for the worker:

- `FORWARD_ADDRESS`: Comma-separated list of email addresses to forward incoming emails to, in order.
- `ENABLE_FORWARD`: Set to `false` to disable forwarding and store all emails in R2 (useful for testing). Set to `true` (default) to enable forwarding.

## License

See [LICENSE](LICENSE) for details.
