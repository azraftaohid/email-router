# email-router

A Cloudflare Email Worker for routing incoming emails using Cloudflare Email Routing.

## Overview

This repository contains the code for the `email-router` Cloudflare Email Worker. It processes incoming emails and forwards them based on the strategy defined in the `ForwardStrategy` environment variable. Depending on the strategy, emails are either forwarded sequentially until the first success or sent to all provided addresses. Additionally, saving emails to a Cloudflare R2 bucket is controlled by the `KEEP_COPY` environment variable, allowing flexible retention policies.

## Features

- Receives and processes incoming emails via [Cloudflare Email Routing](https://www.cloudflare.com/developer-platform/products/email-routing/).
- Forwards to one or more email addresses.
- Configurable email retention in a Cloudflare R2 bucket based on delivery outcome and environment settings.

## Directory structure

```plain
/src         # Source code for the email router worker
README.md    # Project documentation
```

## Installation guide

1. **Ensure Cloudflare Email Routing is set up**  
    Go to desired Cloudflare zone > Email and setup Email Routing accordingly.
1. **Create an R2 bucket**  
    Go to Cloudflare dashboard and create a new R2 bucket for storage.
1. **Clone this repository**  
    Run the following to clone this repository locally:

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
    Set appropriate values to environment variables in [wrangler.jsonc](./wrangler.jsonc) or via the Cloudflare dashboard later.
1. **Deploy to cloudflare**  
    Run `yarn deploy` to deploy this worker to Cloudflare.
1. **Set Email destination to this worker**  
    Go to desired Cloudflare zone > Email Routing, and in the routing rules section, point to this worker as destination.

## Configuration

Set the following environment variables for the worker:

- `FORWARD_ADDRESS`: Comma-separated list of email addresses to forward incoming emails to, in order.
- `ForwardStrategy`: Defines the forwarding strategy. Set to `failover` to forward sequentially until the first success, or `all` to forward to all addresses.
- `KEEP_COPY`: Controls when emails are saved to the R2 bucket:
  - `always`: Save all messages in `.eml` format.
  - `never`: Never save a copy.
  - `undeliverable-only`: Save only messages that were not delivered as per forward strategy.

## Test

Test locally with [Wrangler](https://developers.cloudflare.com/workers/wrangler/) by:

1. **Ensure dependencies are installed**  
    Run `yarn init` to install dependencies.
1. **Start local development server**  
    Run `yarn dev` to start the server using Wrangler.
1. **Post a sample email to the exposed local `/cdn-cgi/handler/email` endpoint**  

    ```bash
    curl --request POST 'http://localhost:8787/cdn-cgi/handler/email' \
      --url-query 'from=sender@example.com' \
      --url-query 'to=recipient@example.com' \
      --header 'Content-Type: application/json' \
      --data-raw 'Received: from smtp.example.com (127.0.0.1)
            by cloudflare-email.com (unknown) id 4fwwffRXOpyR
            for <recipient@example.com>; Tue, 27 Aug 2024 15:50:20 +0000
    From: "John" <sender@example.com>
    Reply-To: sender@example.com
    To: recipient@example.com
    Subject: Testing Email Workers Local Dev
    Content-Type: text/html; charset="windows-1252"
    X-Mailer: Curl
    Date: Tue, 27 Aug 2024 08:49:44 -0700
    Message-ID: <6114391943504294873000@ZSH-GHOSTTY>
    
    Hi there'
    ```

1. **Check logs for behaviors**  
1. **Optionally, retrieve the saved `.eml` file from R2**  
    Run the following:

    ```bash
    npx wrangler r2 object get <bucket_name>/<path_to_object>
    ```

    Where, <bucket_name> is the name of the bucket as set during creation. And <path_to_object> is the path found from logs.

## License

See [LICENSE](LICENSE) for details.
