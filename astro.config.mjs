import { defineConfig, passthroughImageService } from 'astro/config';

export default defineConfig({
  site: 'https://www.yoann.co',
  // Its first address
  redirects: { '/winamp': '/my-music/' },
  // The images in src/content are already resized and compressed.
  image: { service: passthroughImageService() },
});
