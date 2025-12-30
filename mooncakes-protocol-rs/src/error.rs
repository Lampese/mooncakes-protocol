use thiserror::Error;

/// Error type for mooncakes-protocol
#[derive(Error, Debug)]
pub enum Error {
    /// JSON parsing error
    #[error("JSON parse error: {0}")]
    Json(#[from] serde_json::Error),

    /// HTTP request error
    #[cfg(feature = "client")]
    #[error("HTTP request error: {0}")]
    Http(#[from] reqwest::Error),

    /// Invalid data error
    #[error("Invalid data: {0}")]
    InvalidData(String),

    /// Not found error
    #[error("Not found: {0}")]
    NotFound(String),
}

/// Result type alias
pub type Result<T> = std::result::Result<T, Error>;

