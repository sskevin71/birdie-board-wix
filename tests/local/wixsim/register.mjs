import { register } from 'node:module';
import './store.mjs';
register('./loader.mjs', import.meta.url);
