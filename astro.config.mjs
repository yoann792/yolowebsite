import { defineConfig, passthroughImageService } from 'astro/config';

export default defineConfig({
  site: 'https://www.yoann.co',
  // The images in src/content are already resized and compressed.
  image: { service: passthroughImageService() },
});
