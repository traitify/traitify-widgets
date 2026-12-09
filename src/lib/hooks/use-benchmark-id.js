import {useRecoilValue} from "recoil";
import {benchmarkIDState} from "lib/recoil";

export default function useBenchmarkID() {
  return useRecoilValue(benchmarkIDState);
}
