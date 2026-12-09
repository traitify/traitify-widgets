import {createRef} from "react";
import useSettings from "lib/hooks/use-settings";
import ComponentHandler from "support/component-handler";
import {mockSettings} from "support/container/http";
import useContainer from "support/hooks/use-container";

describe("useSettings", () => {
  let settings;

  function Component() {
    settings.current = useSettings();

    return null;
  }

  const container = useContainer();
  const settingsCacheKeys = () => container.cache.set.mock.calls
    .map(([key]) => key)
    .filter((key) => key.includes("settings"));

  beforeEach(() => {
    settings = createRef();
    mockSettings({enable_feature: true});
  });

  afterEach(() => {
    container.http.authKey = undefined;
  });

  it("caches settings by the auth key", async() => {
    container.http.authKey = "org-key";
    const component = await ComponentHandler.setup(Component);
    await component.update();

    expect(settings.current).toEqual({enableFeature: true});
    expect(settingsCacheKeys()).toEqual([expect.stringContaining("settings.org-key")]);
  });

  it("skips the cache without an auth key", async() => {
    const component = await ComponentHandler.setup(Component);
    await component.update();

    expect(settings.current).toEqual({enableFeature: true});
    expect(settingsCacheKeys()).toEqual([]);
  });
});
