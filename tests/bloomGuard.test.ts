import { describe, it, expect } from 'vitest';
import { BloomEffect } from 'postprocessing';
import { guardBloomInput } from '../src/render/post';

// One NaN or infinite pixel from the scene must not become a black square once bloom's mipmap blur
// has spread it: bloom's first step reads such a pixel (and a negative one) as black.

describe('bloom: a bad pixel stays one pixel', () => {
  it('its luminance pass reads NaN, infinite and negative pixels as black', () => {
    const bloom = new BloomEffect({ mipmapBlur: true, luminanceThreshold: 0.82 });
    expect(guardBloomInput(bloom)).toBe(true);
    const frag = bloom.luminanceMaterial.fragmentShader;
    const read = frag.indexOf('texture2D(inputBuffer,vUv)');
    const guard = frag.indexOf('isnan(texel)');
    // the guard comes straight after the read, before anything uses the pixel
    expect(read).toBeGreaterThan(0);
    expect(guard).toBeGreaterThan(read);
    expect(frag.indexOf('luminance(texel.rgb)')).toBeGreaterThan(guard);
    expect(frag).toContain('isinf(texel)');
    expect(frag).toContain('max(texel,vec4(0.0))');
    // and guarding twice changes nothing more
    expect(guardBloomInput(bloom)).toBe(true);
    expect(bloom.luminanceMaterial.fragmentShader).toBe(frag);
    bloom.dispose();
  });
});
