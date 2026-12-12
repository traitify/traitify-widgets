import {noWait, selector} from "recoil";
import {responseToErrors} from "lib/common/errors";
import dig from "lib/common/object/dig";
import {activeAssessmentQuery} from "./assessment";
import {
  benchmarkIDState,
  cacheState,
  graphqlState,
  httpState,
  listenerState,
  localeState,
  safeCacheKeyState
} from "./base";
import {orderState} from "./order";

export const benchmarkQuery = selector({
  get: async({get}) => {
    const benchmarkID = get(benchmarkIDState);
    if(!benchmarkID) { return null; }

    const cache = get(cacheState);
    const cacheKey = get(safeCacheKeyState({id: benchmarkID, type: "benchmark"}));
    const cached = cache.get(cacheKey);
    if(cached) { return cached; }

    const GraphQL = get(graphqlState);
    const http = get(httpState);
    const params = {
      query: GraphQL.benchmark.get,
      variables: {benchmarkID, localeKey: get(localeState)}
    };
    const {path} = GraphQL.benchmark;
    const response = await http.post({path, params}).catch((e) => ({errors: [e.message]}));
    if(response.errors) {
      console.warn("benchmark", response.errors); /* eslint-disable-line no-console */
      get(listenerState).trigger("Error.append", responseToErrors({method: "POST", path, response}));
    }
    if(!response.data) { return null; }

    const benchmark = response.data.getDimensionRangeBenchmark;
    if(benchmark) { cache.set(cacheKey, benchmark); }

    return benchmark;
  },
  key: "benchmark"
});

export const benchmarkTagState = selector({
  get: ({get}) => {
    const loadable = get(noWait(activeAssessmentQuery));
    const assessment = loadable.state === "hasValue" ? loadable.contents : {};
    return dig(assessment, "recommendation", "benchmark_tag");
  },
  key: "benchmark/tag"
});

// NOTE: Only loads the benchmark once the order is completed, so surveys don't request it
export const resultsBenchmarkQuery = selector({
  get: ({get}) => {
    const loadable = get(noWait(orderState));
    const order = loadable.state === "hasValue" ? loadable.contents : null;
    if(!order || order.status !== "completed") { return null; }

    return get(benchmarkQuery);
  },
  key: "benchmark/results"
});
