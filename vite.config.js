import {fileURLToPath} from 'node:url';
export default {
  base: './',
  build: {
    rolldownOptions: {
      input: {
        game: fileURLToPath(new URL('./index.html', import.meta.url)),
        flow: fileURLToPath(new URL('./flow-study/index.html', import.meta.url)),
      },
    },
  },
};
