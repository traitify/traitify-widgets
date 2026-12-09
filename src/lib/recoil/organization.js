import {selector} from "recoil";
import {responseToErrors} from "lib/common/errors";
import camelCase from "lib/common/string/camel-case";
import {
  cacheState,
  httpState,
  listenerState,
  safeCacheKeyState
} from "./base";

export const settingsQuery = selector({
  get: async({get}) => {
    const http = get(httpState);
    const cache = get(cacheState);
    const cacheKey = http.authKey && get(safeCacheKeyState({id: http.authKey, type: "settings"}));
    const cached = cacheKey && cache.get(cacheKey);
    if(cached) { return cached; }

    const path = "/organizations/settings";
    const response = await http.get(path).catch((e) => ({errors: [e.message]}));
    if(!response) { return; }
    if(response.errors) {
      console.warn("organization-settings", response.errors); /* eslint-disable-line no-console */
      get(listenerState).trigger("Error.append", responseToErrors({method: "GET", path, response}));
      return;
    }

    const settings = Object.keys(response).reduce(
      (newObject, key) => ({...newObject, [camelCase(key)]: response[key]}),
      {}
    );
    if(cacheKey) { cache.set(cacheKey, settings, {expiresIn: 60 * 60 * 3}); }

    return settings;
  },
  key: "settings"
});

export const translationsQuery = selector({
  get: async({get}) => {
    const http = get(httpState);
    const cache = get(cacheState);
    const cacheKey = http.authKey && get(safeCacheKeyState({id: http.authKey, type: "translations"}));
    const cached = cacheKey && cache.get(cacheKey);
    if(cached) { return cached; }

    const path = "/xavier/translations";
    const response = await http.get(path, {project: "widgets"}).catch((e) => ({errors: [e.message]}));
    if(!response) { return; }
    if(response.errors) {
      console.warn("organization-translations", response.errors); /* eslint-disable-line no-console */
      get(listenerState).trigger("Error.append", responseToErrors({method: "GET", path, response}));
      return;
    }

    if(cacheKey) { cache.set(cacheKey, response, {expiresIn: 60 * 60 * 3}); }

    return response;
  },
  key: "translations"
});
