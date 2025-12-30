import { describe, it, expect, beforeAll } from 'vitest';
import {
  MooncakesClient,
  getRecentModules,
  getStatistics,
  getUser,
  type ModuleSummary,
  type Statistics,
  type UserInfo,
  type Resource,
  type PackageData,
  type ModuleIndex,
} from '../index.js';

// ============================================================================
// MooncakesClient Tests
// ============================================================================

describe('MooncakesClient', () => {
  const client = new MooncakesClient();

  // Cache request results to avoid repeated requests
  let cachedModules: ModuleSummary[];
  let cachedStats: Statistics;
  let cachedUser: UserInfo;
  let cachedModuleResource: Resource;
  let cachedPackageResource: Resource;
  let cachedPackageData: PackageData;
  let cachedModuleIndex: ModuleIndex;

  // Pre-load all required data
  beforeAll(async () => {
    [
      cachedModules,
      cachedStats,
      cachedUser,
      cachedModuleResource,
      cachedPackageResource,
      cachedPackageData,
      cachedModuleIndex,
    ] = await Promise.all([
      client.getRecentModules(10),
      client.getStatistics(),
      client.getUser('moonbitlang'),
      client.getResource('moonbitlang/core'),
      client.getResource('moonbitlang/core/array'),
      client.getPackageData('moonbitlang/core/array'),
      client.getModuleIndex('moonbitlang/core'),
    ]);
  }, 60000);

  describe('getRecentModules', () => {
    it('should get recently updated module list', () => {
      expect(Array.isArray(cachedModules)).toBe(true);
      expect(cachedModules.length).toBeLessThanOrEqual(10);
      
      if (cachedModules.length > 0) {
        const mod = cachedModules[0];
        expect(mod).toHaveProperty('name');
        expect(mod).toHaveProperty('version');
        expect(mod).toHaveProperty('created_at');
      }
    });
  });

  describe('getAllModules', () => {
    it('should get all modules list', async () => {
      const modules = await client.getAllModules();
      
      expect(Array.isArray(modules)).toBe(true);
      expect(modules.length).toBeGreaterThan(0);
      
      const mod = modules[0];
      expect(mod).toHaveProperty('name');
      expect(mod).toHaveProperty('version');
    });
  });

  describe('getStatistics', () => {
    it('should get statistics', () => {
      expect(cachedStats).toHaveProperty('total_modules');
      expect(cachedStats).toHaveProperty('total_packages');
      expect(cachedStats).toHaveProperty('total_lines');
      expect(typeof cachedStats.total_modules).toBe('number');
      expect(cachedStats.total_modules).toBeGreaterThan(0);
    });
  });

  describe('getUser', () => {
    it('should get user info', () => {
      expect(cachedUser).toHaveProperty('username');
      expect(cachedUser.username).toBe('moonbitlang');
      expect(cachedUser).toHaveProperty('modules');
      expect(Array.isArray(cachedUser.modules)).toBe(true);
    });

    it('should throw error when user not found', async () => {
      await expect(client.getUser('__nonexistent_user_12345__')).rejects.toThrow();
    });
  });

  describe('getResource', () => {
    it('should get module resource info', () => {
      expect(cachedModuleResource).toHaveProperty('readme_content');
      expect(cachedModuleResource).toHaveProperty('kind');
      expect(cachedModuleResource.kind.kind).toBe('module');
      
      if (cachedModuleResource.kind.kind === 'module') {
        expect(cachedModuleResource.kind.meta_info.name).toBe('moonbitlang/core');
      }
    });

    it('should get package resource info', () => {
      expect(cachedPackageResource).toHaveProperty('readme_content');
      expect(cachedPackageResource.kind.kind).toBe('package');
      
      if (cachedPackageResource.kind.kind === 'package') {
        expect(cachedPackageResource.kind.source_files.length).toBeGreaterThan(0);
      }
    });
  });

  describe('getPackageData', () => {
    it('should get package documentation data', () => {
      expect(cachedPackageData).toHaveProperty('name');
      expect(cachedPackageData.name).toBe('moonbitlang/core/array');
      expect(cachedPackageData).toHaveProperty('types');
      expect(cachedPackageData).toHaveProperty('traits');
      expect(cachedPackageData).toHaveProperty('values');
      expect(Array.isArray(cachedPackageData.types)).toBe(true);
    });
  });

  describe('getModuleIndex', () => {
    it('should get module index', () => {
      expect(cachedModuleIndex).toHaveProperty('name');
      expect(cachedModuleIndex.name).toBe('moonbitlang');
      expect(cachedModuleIndex).toHaveProperty('childs');
      expect(Array.isArray(cachedModuleIndex.childs)).toBe(true);
      
      // Find core node
      const coreNode = cachedModuleIndex.childs.find(c => c.name === 'core');
      expect(coreNode).toBeDefined();
      expect(coreNode!.childs.length).toBeGreaterThan(0);
    });

    it('should contain sub-package info', () => {
      const coreNode = cachedModuleIndex.childs.find(c => c.name === 'core');
      const arrayNode = coreNode?.childs.find(c => c.name === 'array');
      
      expect(arrayNode).toBeDefined();
      expect(arrayNode!.package).not.toBeNull();
      expect(arrayNode!.package!.path).toBe('moonbitlang/core/array');
    });
  });

  describe('getReadme', () => {
    it('should get README content', () => {
      // Use cached resource directly
      const readme = cachedModuleResource.readme_content;
      
      expect(typeof readme).toBe('string');
      expect(readme.length).toBeGreaterThan(0);
      expect(readme).toContain('moonbitlang/core');
    });
  });

  describe('getSourceFile', () => {
    it('should get source file HTML content', async () => {
      const html = await client.getSourceFile('moonbitlang/core/array', 'array.mbt');
      
      expect(typeof html).toBe('string');
      expect(html.length).toBeGreaterThan(0);
    });
  });
});

// ============================================================================
// Convenience Function Tests
// ============================================================================

describe('Convenience Functions', () => {
  it('getRecentModules should work', async () => {
    const modules = await getRecentModules(5);
    expect(Array.isArray(modules)).toBe(true);
  });

  it('getStatistics should work', async () => {
    const stats = await getStatistics();
    expect(stats.total_modules).toBeGreaterThan(0);
  });

  it('getUser should work', async () => {
    const user = await getUser('moonbitlang');
    expect(user.username).toBe('moonbitlang');
  });
});

// ============================================================================
// Custom Configuration Tests
// ============================================================================

describe('Custom Configuration', () => {
  it('should support custom baseUrl', async () => {
    const client = new MooncakesClient({
      baseUrl: 'https://mooncakes.io',
    });
    
    const stats = await client.getStatistics();
    expect(stats.total_modules).toBeGreaterThan(0);
  });
});
