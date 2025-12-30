import type {
  ModuleSummary,
  Statistics,
  UserInfo,
  CodeFrequency,
  Resource,
  PackageData,
  ModuleIndex,
  FullModuleData,
} from './types.js';
import {
  parseResource,
  parsePackageData,
  parseModuleIndex,
  ParseError,
} from './parsers.js';
import { getAllPackagePaths } from './utils.js';

// ============================================================================
// Client Options
// ============================================================================

/** Client configuration options */
export interface MooncakesClientOptions {
  /** API base URL */
  baseUrl?: string;
  /** Static assets base URL */
  assetsBaseUrl?: string;
  /** Custom fetch function */
  fetch?: typeof fetch;
  /** Request timeout in milliseconds */
  timeout?: number;
  /** Max concurrent requests for batch operations */
  concurrency?: number;
}

/** Default options */
const DEFAULT_OPTIONS: Required<MooncakesClientOptions> = {
  baseUrl: 'https://mooncakes.io',
  assetsBaseUrl: 'https://mooncakes.io/assets',
  fetch: globalThis.fetch,
  timeout: 60000,
  concurrency: 5,
};

// ============================================================================
// Client Implementation
// ============================================================================

/** Mooncakes API client */
export class MooncakesClient {
  private readonly options: Required<MooncakesClientOptions>;

  constructor(options: MooncakesClientOptions = {}) {
    this.options = { ...DEFAULT_OPTIONS, ...options };
  }

  /** Send request */
  private async request<T>(url: string): Promise<T> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.options.timeout);

    try {
      const response = await this.options.fetch(url, {
        signal: controller.signal,
        headers: {
          'Accept': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      return await response.json() as T;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  // ==========================================================================
  // API Endpoints
  // ==========================================================================

  /**
   * Get recently updated modules
   * @param limit Number of results, default 20
   */
  async getRecentModules(limit: number = 20): Promise<ModuleSummary[]> {
    const url = `${this.options.baseUrl}/api/v0/modules/recent?limit=${limit}`;
    return this.request<ModuleSummary[]>(url);
  }

  /**
   * Get all modules (only latest version of each)
   */
  async getAllModules(): Promise<ModuleSummary[]> {
    const url = `${this.options.baseUrl}/api/v0/modules/all`;
    return this.request<ModuleSummary[]>(url);
  }

  /**
   * Get module statistics
   */
  async getStatistics(): Promise<Statistics> {
    const url = `${this.options.baseUrl}/api/v0/modules/statistics`;
    return this.request<Statistics>(url);
  }

  /**
   * Get user info
   * @param username Username
   */
  async getUser(username: string): Promise<UserInfo> {
    const url = `${this.options.baseUrl}/api/v0/user/${encodeURIComponent(username)}`;
    return this.request<UserInfo>(url);
  }

  /**
   * Get user code frequency
   * @param username Username
   * @param startDate Start date (YYYY-MM-DD)
   * @param endDate End date (YYYY-MM-DD)
   */
  async getUserCodeFrequency(
    username: string,
    startDate: string,
    endDate: string
  ): Promise<CodeFrequency> {
    const url = `${this.options.baseUrl}/api/v0/user/${encodeURIComponent(username)}/code-frequency?start_date=${startDate}&end_date=${endDate}`;
    return this.request<CodeFrequency>(url);
  }

  // ==========================================================================
  // Static Resources
  // ==========================================================================

  /**
   * Get resource info
   * @param path Module/package path, e.g. "moonbitlang/core" or "moonbitlang/core/array"
   */
  async getResource(path: string): Promise<Resource> {
    const normalizedPath = path.replace(/^\/+|\/+$/g, '');
    const url = `${this.options.assetsBaseUrl}/${normalizedPath}/resource.json`;
    const data = await this.request<unknown>(url);
    return parseResource(data);
  }

  /**
   * Get package data
   * @param path Package path, e.g. "moonbitlang/core/array"
   */
  async getPackageData(path: string): Promise<PackageData> {
    const normalizedPath = path.replace(/^\/+|\/+$/g, '');
    const url = `${this.options.assetsBaseUrl}/${normalizedPath}/package_data.json`;
    const data = await this.request<unknown>(url);
    return parsePackageData(data);
  }

  /**
   * Get module index
   * @param path Module path, e.g. "moonbitlang/core"
   */
  async getModuleIndex(path: string): Promise<ModuleIndex> {
    const normalizedPath = path.replace(/^\/+|\/+$/g, '');
    const url = `${this.options.assetsBaseUrl}/${normalizedPath}/module_index.json`;
    const data = await this.request<unknown>(url);
    return parseModuleIndex(data);
  }

  /**
   * Get README content
   * @param path Module/package path
   */
  async getReadme(path: string): Promise<string> {
    const resource = await this.getResource(path);
    return resource.readme_content;
  }

  /**
   * Get source file content (HTML format)
   * @param path Package path
   * @param filename File name, e.g. "array.mbt"
   */
  async getSourceFile(path: string, filename: string): Promise<string> {
    const normalizedPath = path.replace(/^\/+|\/+$/g, '');
    const htmlFilename = filename.endsWith('.html') ? filename : `${filename}.html`;
    const url = `${this.options.assetsBaseUrl}/${normalizedPath}/${htmlFilename}`;
    
    const response = await this.options.fetch(url);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    return response.text();
  }

  // ==========================================================================
  // Batch Operations
  // ==========================================================================

  /**
   * Get multiple package data in batch
   * @param paths Array of package paths
   * @param onProgress Optional progress callback
   * @returns Map from path to PackageData
   */
  async getPackageDataBatch(
    paths: string[],
    onProgress?: (completed: number, total: number) => void
  ): Promise<Map<string, PackageData>> {
    const results = new Map<string, PackageData>();
    let completed = 0;
    const total = paths.length;

    // Process in chunks based on concurrency
    const chunks: string[][] = [];
    for (let i = 0; i < paths.length; i += this.options.concurrency) {
      chunks.push(paths.slice(i, i + this.options.concurrency));
    }

    for (const chunk of chunks) {
      const promises = chunk.map(async (path) => {
        try {
          const data = await this.getPackageData(path);
          results.set(path, data);
        } catch (error) {
          // Skip failed packages, or re-throw if you want strict behavior
          console.warn(`Failed to fetch package ${path}:`, error);
        }
        completed++;
        onProgress?.(completed, total);
      });

      await Promise.all(promises);
    }

    return results;
  }

  /**
   * Get full module data including all packages
   * @param path Module path, e.g. "moonbitlang/core"
   * @param onProgress Optional progress callback
   * @returns Full module data
   */
  async getFullModuleData(
    path: string,
    onProgress?: (completed: number, total: number, currentPath: string) => void
  ): Promise<FullModuleData> {
    // Step 1: Get resource and index
    const [resource, index] = await Promise.all([
      this.getResource(path),
      this.getModuleIndex(path),
    ]);

    // Step 2: Get all package paths from index
    const packagePaths = getAllPackagePaths(index);
    const total = packagePaths.length;
    let completed = 0;

    // Step 3: Fetch all package data in batches
    const packages = new Map<string, PackageData>();
    const chunks: string[][] = [];
    for (let i = 0; i < packagePaths.length; i += this.options.concurrency) {
      chunks.push(packagePaths.slice(i, i + this.options.concurrency));
    }

    for (const chunk of chunks) {
      const promises = chunk.map(async (pkgPath) => {
        try {
          const data = await this.getPackageData(pkgPath);
          packages.set(pkgPath, data);
        } catch (error) {
          console.warn(`Failed to fetch package ${pkgPath}:`, error);
        }
        completed++;
        onProgress?.(completed, total, pkgPath);
      });

      await Promise.all(promises);
    }

    return {
      path,
      resource,
      index,
      packages,
    };
  }
}

// ============================================================================
// Convenience Functions
// ============================================================================

/** Default client instance */
let defaultClient: MooncakesClient | null = null;

/** Get or create default client */
function getDefaultClient(): MooncakesClient {
  if (!defaultClient) {
    defaultClient = new MooncakesClient();
  }
  return defaultClient;
}

/**
 * Set default client options
 */
export function setDefaultClientOptions(options: MooncakesClientOptions): void {
  defaultClient = new MooncakesClient(options);
}

/**
 * Get recently updated modules
 */
export async function getRecentModules(limit?: number): Promise<ModuleSummary[]> {
  return getDefaultClient().getRecentModules(limit);
}

/**
 * Get all modules
 */
export async function getAllModules(): Promise<ModuleSummary[]> {
  return getDefaultClient().getAllModules();
}

/**
 * Get module statistics
 */
export async function getStatistics(): Promise<Statistics> {
  return getDefaultClient().getStatistics();
}

/**
 * Get user info
 */
export async function getUser(username: string): Promise<UserInfo> {
  return getDefaultClient().getUser(username);
}

/**
 * Get resource info
 */
export async function getResource(path: string): Promise<Resource> {
  return getDefaultClient().getResource(path);
}

/**
 * Get package data
 */
export async function getPackageData(path: string): Promise<PackageData> {
  return getDefaultClient().getPackageData(path);
}

/**
 * Get module index
 */
export async function getModuleIndex(path: string): Promise<ModuleIndex> {
  return getDefaultClient().getModuleIndex(path);
}

/**
 * Get multiple package data in batch
 */
export async function getPackageDataBatch(
  paths: string[],
  onProgress?: (completed: number, total: number) => void
): Promise<Map<string, PackageData>> {
  return getDefaultClient().getPackageDataBatch(paths, onProgress);
}

/**
 * Get full module data including all packages
 */
export async function getFullModuleData(
  path: string,
  onProgress?: (completed: number, total: number, currentPath: string) => void
): Promise<FullModuleData> {
  return getDefaultClient().getFullModuleData(path, onProgress);
}

export { ParseError };
