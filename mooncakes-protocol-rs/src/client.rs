use crate::{
    error::Result,
    types::*,
    utils::get_all_package_paths,
};
use reqwest::Client;
use std::collections::HashMap;
use std::time::Duration;

// ============================================================================
// Client Options
// ============================================================================

/// Client configuration options
#[derive(Debug, Clone)]
pub struct MooncakesClientOptions {
    /// API base URL
    pub base_url: String,
    /// Static assets base URL
    pub assets_base_url: String,
    /// Request timeout
    pub timeout: Duration,
    /// Max concurrent requests for batch operations
    pub concurrency: usize,
}

impl Default for MooncakesClientOptions {
    fn default() -> Self {
        Self {
            base_url: "https://mooncakes.io".to_string(),
            assets_base_url: "https://mooncakes.io/assets".to_string(),
            timeout: Duration::from_secs(60),
            concurrency: 5,
        }
    }
}

// ============================================================================
// Client Implementation
// ============================================================================

/// Mooncakes API client
#[derive(Debug, Clone)]
pub struct MooncakesClient {
    client: Client,
    options: MooncakesClientOptions,
}

impl MooncakesClient {
    /// Create a new client with default options
    pub fn new() -> Self {
        Self::with_options(MooncakesClientOptions::default())
    }

    /// Create a new client with custom options
    pub fn with_options(options: MooncakesClientOptions) -> Self {
        let client = Client::builder()
            .timeout(options.timeout)
            .build()
            .expect("Failed to create HTTP client");

        Self { client, options }
    }

    // ========================================================================
    // API Endpoints
    // ========================================================================

    /// Get recently updated modules
    pub async fn get_recent_modules(&self, limit: u32) -> Result<Vec<ModuleSummary>> {
        let url = format!(
            "{}/api/v0/modules/recent?limit={}",
            self.options.base_url, limit
        );
        let resp = self.client.get(&url).send().await?;
        Ok(resp.json().await?)
    }

    /// Get all modules (only latest version of each)
    pub async fn get_all_modules(&self) -> Result<Vec<ModuleSummary>> {
        let url = format!("{}/api/v0/modules/all", self.options.base_url);
        let resp = self.client.get(&url).send().await?;
        Ok(resp.json().await?)
    }

    /// Get module statistics
    pub async fn get_statistics(&self) -> Result<Statistics> {
        let url = format!("{}/api/v0/modules/statistics", self.options.base_url);
        let resp = self.client.get(&url).send().await?;
        Ok(resp.json().await?)
    }

    /// Get user info
    pub async fn get_user(&self, username: &str) -> Result<UserInfo> {
        let url = format!("{}/api/v0/user/{}", self.options.base_url, username);
        let resp = self.client.get(&url).send().await?;
        Ok(resp.json().await?)
    }

    /// Get user code frequency
    pub async fn get_user_code_frequency(
        &self,
        username: &str,
        start_date: &str,
        end_date: &str,
    ) -> Result<CodeFrequency> {
        let url = format!(
            "{}/api/v0/user/{}/code-frequency?start_date={}&end_date={}",
            self.options.base_url, username, start_date, end_date
        );
        let resp = self.client.get(&url).send().await?;
        Ok(resp.json().await?)
    }

    // ========================================================================
    // Static Resources
    // ========================================================================

    /// Get resource info
    pub async fn get_resource(&self, path: &str) -> Result<Resource> {
        let normalized_path = path.trim_matches('/');
        let url = format!(
            "{}/{}/resource.json",
            self.options.assets_base_url, normalized_path
        );
        let resp = self.client.get(&url).send().await?;
        Ok(resp.json().await?)
    }

    /// Get package data
    pub async fn get_package_data(&self, path: &str) -> Result<PackageData> {
        let normalized_path = path.trim_matches('/');
        let url = format!(
            "{}/{}/package_data.json",
            self.options.assets_base_url, normalized_path
        );
        let resp = self.client.get(&url).send().await?;
        Ok(resp.json().await?)
    }

    /// Get module index
    pub async fn get_module_index(&self, path: &str) -> Result<ModuleIndex> {
        let normalized_path = path.trim_matches('/');
        let url = format!(
            "{}/{}/module_index.json",
            self.options.assets_base_url, normalized_path
        );
        let resp = self.client.get(&url).send().await?;
        Ok(resp.json().await?)
    }

    /// Get README content
    pub async fn get_readme(&self, path: &str) -> Result<String> {
        let resource = self.get_resource(path).await?;
        Ok(resource.readme_content)
    }

    /// Get source file content (HTML format)
    pub async fn get_source_file(&self, path: &str, filename: &str) -> Result<String> {
        let normalized_path = path.trim_matches('/');
        let html_filename = if filename.ends_with(".html") {
            filename.to_string()
        } else {
            format!("{}.html", filename)
        };
        let url = format!(
            "{}/{}/{}",
            self.options.assets_base_url, normalized_path, html_filename
        );
        let resp = self.client.get(&url).send().await?;
        Ok(resp.text().await?)
    }

    // ========================================================================
    // Batch Operations
    // ========================================================================

    /// Get multiple package data in batch
    pub async fn get_package_data_batch(
        &self,
        paths: &[String],
    ) -> Result<HashMap<String, PackageData>> {
        let mut results = HashMap::new();

        // Process in chunks based on concurrency
        for chunk in paths.chunks(self.options.concurrency) {
            let futures: Vec<_> = chunk
                .iter()
                .map(|path| async {
                    let data = self.get_package_data(path).await;
                    (path.clone(), data)
                })
                .collect();

            let chunk_results = futures::future::join_all(futures).await;

            for (path, result) in chunk_results {
                if let Ok(data) = result {
                    results.insert(path, data);
                }
            }
        }

        Ok(results)
    }

    /// Get full module data including all packages
    pub async fn get_full_module_data(&self, path: &str) -> Result<FullModuleData> {
        // Step 1: Get resource and index
        let (resource, index) = tokio::join!(
            self.get_resource(path),
            self.get_module_index(path)
        );
        
        let resource = resource?;
        let index = index?;

        // Step 2: Get all package paths from index
        let package_paths = get_all_package_paths(&index);

        // Step 3: Fetch all package data in batches
        let packages = self.get_package_data_batch(&package_paths).await?;

        Ok(FullModuleData {
            path: path.to_string(),
            resource,
            index,
            packages,
        })
    }
}

impl Default for MooncakesClient {
    fn default() -> Self {
        Self::new()
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use serial_test::serial;
    use std::sync::OnceLock;

    // Shared client to avoid creating new connections for each test
    static CLIENT: OnceLock<MooncakesClient> = OnceLock::new();

    fn client() -> &'static MooncakesClient {
        CLIENT.get_or_init(|| MooncakesClient::new())
    }

    // ========================================================================
    // API Endpoint Tests
    // ========================================================================

    #[tokio::test]
    #[serial]
    async fn test_get_statistics() {
        let stats = client().get_statistics().await.unwrap();
        assert!(stats.total_modules > 0);
        assert!(stats.total_packages > 0);
        assert!(stats.total_lines > 0);
    }

    #[tokio::test]
    #[serial]
    async fn test_get_recent_modules() {
        let modules = client().get_recent_modules(10).await.unwrap();
        assert!(!modules.is_empty());
        assert!(modules.len() <= 10);
        
        let first = &modules[0];
        assert!(!first.name.is_empty());
        assert!(!first.version.is_empty());
    }

    #[tokio::test]
    #[serial]
    async fn test_get_all_modules() {
        let modules = client().get_all_modules().await.unwrap();
        assert!(!modules.is_empty());
    }

    #[tokio::test]
    #[serial]
    async fn test_get_user() {
        let user = client().get_user("moonbitlang").await.unwrap();
        assert_eq!(user.username, "moonbitlang");
        assert!(!user.modules.is_empty());
    }

    #[tokio::test]
    #[serial]
    async fn test_get_user_not_found() {
        let result = client().get_user("__nonexistent_user_12345__").await;
        assert!(result.is_err());
    }

    // ========================================================================
    // Static Resource Tests
    // ========================================================================

    #[tokio::test]
    #[serial]
    async fn test_get_module_resource() {
        let resource = client().get_resource("moonbitlang/core").await.unwrap();
        assert!(!resource.readme_content.is_empty());
        
        match &resource.kind {
            ResourceKind::Module { meta_info, .. } => {
                assert_eq!(meta_info.name, "moonbitlang/core");
            }
            _ => panic!("Expected Module resource"),
        }
    }

    #[tokio::test]
    #[serial]
    async fn test_get_package_resource() {
        let resource = client().get_resource("moonbitlang/core/array").await.unwrap();
        assert!(!resource.readme_content.is_empty());
        
        match &resource.kind {
            ResourceKind::Package { source_files, .. } => {
                assert!(!source_files.is_empty());
            }
            _ => panic!("Expected Package resource"),
        }
    }

    #[tokio::test]
    #[serial]
    async fn test_get_package_data() {
        let pkg = client().get_package_data("moonbitlang/core/array").await.unwrap();
        assert_eq!(pkg.name, "moonbitlang/core/array");
    }

    #[tokio::test]
    #[serial]
    async fn test_get_module_index() {
        let index = client().get_module_index("moonbitlang/core").await.unwrap();
        assert_eq!(index.name, "moonbitlang");
        assert!(!index.childs.is_empty());
        
        // Find core node
        let core = index.childs.iter().find(|c| c.name == "core");
        assert!(core.is_some());
        assert!(!core.unwrap().childs.is_empty());
    }

    #[tokio::test]
    #[serial]
    async fn test_get_module_index_contains_packages() {
        let index = client().get_module_index("moonbitlang/core").await.unwrap();
        
        let core = index.childs.iter().find(|c| c.name == "core").unwrap();
        let array = core.childs.iter().find(|c| c.name == "array");
        
        assert!(array.is_some());
        let array = array.unwrap();
        assert!(array.package.is_some());
        assert_eq!(array.package.as_ref().unwrap().path, "moonbitlang/core/array");
    }

    #[tokio::test]
    #[serial]
    async fn test_get_readme() {
        let readme = client().get_readme("moonbitlang/core").await.unwrap();
        assert!(!readme.is_empty());
        assert!(readme.contains("moonbitlang/core"));
    }

    #[tokio::test]
    #[serial]
    async fn test_get_source_file() {
        let html = client().get_source_file("moonbitlang/core/array", "array.mbt").await.unwrap();
        assert!(!html.is_empty());
    }

    // ========================================================================
    // Batch Operation Tests
    // ========================================================================

    #[tokio::test]
    #[serial]
    async fn test_get_package_data_batch() {
        let paths = vec![
            "moonbitlang/core/array".to_string(),
            "moonbitlang/core/bool".to_string(),
        ];
        
        let results = client().get_package_data_batch(&paths).await.unwrap();
        assert_eq!(results.len(), 2);
        assert!(results.contains_key("moonbitlang/core/array"));
        assert!(results.contains_key("moonbitlang/core/bool"));
    }

    // ========================================================================
    // Custom Options Tests
    // ========================================================================

    #[tokio::test]
    #[serial]
    async fn test_custom_options() {
        let custom = MooncakesClient::with_options(MooncakesClientOptions {
            base_url: "https://mooncakes.io".to_string(),
            ..Default::default()
        });
        
        let stats = custom.get_statistics().await.unwrap();
        assert!(stats.total_modules > 0);
    }
}

