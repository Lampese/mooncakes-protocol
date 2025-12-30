//! # Mooncakes Protocol
//!
//! Protocol library for accessing mooncakes.io content and package data.
//!
//! ## Features
//!
//! - `client` (default): Enables HTTP client for fetching data from mooncakes.io
//!
//! ## Usage
//!
//! ```rust,no_run
//! use mooncakes_protocol::{MooncakesClient, Result};
//!
//! #[tokio::main]
//! async fn main() -> Result<()> {
//!     let client = MooncakesClient::new();
//!     
//!     // Get recently updated modules
//!     let modules = client.get_recent_modules(20).await?;
//!     
//!     // Get module resource
//!     let resource = client.get_resource("moonbitlang/core").await?;
//!     
//!     // Get package data
//!     let pkg_data = client.get_package_data("moonbitlang/core/array").await?;
//!     
//!     Ok(())
//! }
//! ```

mod types;
mod error;
mod utils;

#[cfg(feature = "client")]
mod client;

#[cfg(test)]
mod tests;

pub use types::*;
pub use error::{Error, Result};
pub use utils::*;

#[cfg(feature = "client")]
pub use client::MooncakesClient;
