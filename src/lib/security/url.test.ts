import { describe, expect, it } from 'vitest';
import { normalizeCatalogUrl, sanitizeExternalUrl, upgradeKnownCatalogHttpUrl } from './url';

describe('sanitizeExternalUrl', () => {
  it('accepts valid HTTPS URLs for catalogs, WhatsApp, Telegram, and Correo Argentino', () => {
    expect(sanitizeExternalUrl('https://playerquality.x.yupoo.com/albums')).toBe(
      'https://playerquality.x.yupoo.com/albums'
    );
    expect(sanitizeExternalUrl('https://maiyuyan.x.zhidian-inc.cn/')).toBe(
      'https://maiyuyan.x.zhidian-inc.cn/'
    );
    expect(sanitizeExternalUrl('https://wa.me/8613620452224')).toBe(
      'https://wa.me/8613620452224'
    );
    expect(sanitizeExternalUrl('https://t.me/JerseytroveEric2')).toBe(
      'https://t.me/JerseytroveEric2'
    );
    expect(
      sanitizeExternalUrl('https://www.correoargentino.com.ar/formularios/oidn')
    ).toBe('https://www.correoargentino.com.ar/formularios/oidn');
  });

  it('rejects dangerous schemes, malformed strings, and plain http by default', () => {
    expect(sanitizeExternalUrl('javascript:alert(1)')).toBeNull();
    expect(sanitizeExternalUrl('data:text/html,<script>alert(1)</script>')).toBeNull();
    expect(sanitizeExternalUrl('vbscript:msgbox(1)')).toBeNull();
    expect(sanitizeExternalUrl('file:///etc/passwd')).toBeNull();
    expect(sanitizeExternalUrl('not-a-url')).toBeNull();
    expect(sanitizeExternalUrl('')).toBeNull();
    expect(sanitizeExternalUrl('http://775180006.x.yupoo.com/categories/2854915')).toBeNull();
  });
});

describe('normalizeCatalogUrl', () => {
  it('rewrites legacy .x.zhidian-inc.cn mirror hosts to .x.yupoo.com', () => {
    expect(normalizeCatalogUrl('https://maiyuyan.x.zhidian-inc.cn/')).toBe(
      'https://maiyuyan.x.yupoo.com/'
    );
    expect(
      normalizeCatalogUrl('https://xiaobaimaoyi.x.zhidian-inc.cn/albums?tab=gallery')
    ).toBe('https://xiaobaimaoyi.x.yupoo.com/albums?tab=gallery');
    expect(normalizeCatalogUrl('https://x.zhidian-inc.cn/photos/test/albums')).toBe(
      'https://x.yupoo.com/photos/test/albums'
    );
  });

  it('preserves standard HTTPS URLs and does not rewrite spoofed hosts', () => {
    expect(normalizeCatalogUrl('https://playerquality.x.yupoo.com/albums')).toBe(
      'https://playerquality.x.yupoo.com/albums'
    );
    expect(normalizeCatalogUrl('https://wa.me/8613620452224')).toBe(
      'https://wa.me/8613620452224'
    );
    expect(normalizeCatalogUrl('https://evil.x.zhidian-inc.cn.attacker.com/')).toBe(
      'https://evil.x.zhidian-inc.cn.attacker.com/'
    );
  });

  it('rejects plain http and unsafe schemes', () => {
    expect(normalizeCatalogUrl('http://maiyuyan.x.zhidian-inc.cn/')).toBeNull();
    expect(normalizeCatalogUrl('javascript:alert(1)')).toBeNull();
  });
});

describe('upgradeKnownCatalogHttpUrl', () => {
  it('upgrades legacy http://*.x.yupoo.com URLs to https://', () => {
    expect(
      upgradeKnownCatalogHttpUrl('http://775180006.x.yupoo.com/categories/2854915')
    ).toBe('https://775180006.x.yupoo.com/categories/2854915');
    expect(
      upgradeKnownCatalogHttpUrl('http://munichmy.x.yupoo.com/albums?tab=gallery')
    ).toBe('https://munichmy.x.yupoo.com/albums?tab=gallery');
  });

  it('normalizes legacy .x.zhidian-inc.cn URLs to https://*.x.yupoo.com', () => {
    expect(
      upgradeKnownCatalogHttpUrl('https://minkang.x.zhidian-inc.cn/categories')
    ).toBe('https://minkang.x.yupoo.com/categories');
    expect(upgradeKnownCatalogHttpUrl('http://hongpintiyu.x.zhidian-inc.cn')).toBe(
      'https://hongpintiyu.x.yupoo.com/'
    );
  });

  it('keeps valid https:// URLs unchanged and rejects arbitrary http:// URLs', () => {
    expect(upgradeKnownCatalogHttpUrl('https://minkang.x.yupoo.com/albums')).toBe(
      'https://minkang.x.yupoo.com/albums'
    );
    expect(upgradeKnownCatalogHttpUrl('http://example.com/login')).toBeNull();
    expect(upgradeKnownCatalogHttpUrl('http://evil.x.yupoo.com.attacker.com/')).toBeNull();
    expect(upgradeKnownCatalogHttpUrl('http://evil.x.zhidian-inc.cn.attacker.com/')).toBeNull();
    expect(upgradeKnownCatalogHttpUrl('javascript:alert(1)')).toBeNull();
  });
});
