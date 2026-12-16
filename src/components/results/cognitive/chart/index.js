import {useMemo} from "react";
import times from "lib/common/array/times";
import useBenchmark from "lib/hooks/use-benchmark";
import useComponentEvents from "lib/hooks/use-component-events";
import useDisabledComponent from "lib/hooks/use-disabled-component";
import useOption from "lib/hooks/use-option";
import useResults from "lib/hooks/use-results";
import useSetting from "lib/hooks/use-setting";
import useTranslate from "lib/hooks/use-translate";
import style from "./style.scss";

export default function CognitiveChart() {
  const benchmark = useBenchmark();
  const disabled = useDisabledComponent("Results.Cognitive.Chart", "CognitiveChart");
  const legacy = useSetting("showLegacyCognitiveResults", {fallback: false});
  const results = useResults({surveyType: "cognitive"});
  const scope = useOption("disabledComponentsScope");
  const showHeaders = useOption("showHeaders");
  const translate = useTranslate();
  const data = useMemo(() => {
    if(!results || !results.stenScore) { return []; }

    const ranges = ((benchmark && benchmark.dimensionRanges) || [])
      .filter(({dimensionId}) => dimensionId === results.surveyId);

    return times(10).map((index) => index + 1).map((score) => {
      const active = score === results.stenScore;
      if(ranges.length === 0) { return {active, label: score, rank: "other"}; }

      const range = ranges.find(({maxScore, minScore}) => score >= minScore && score <= maxScore);

      return {active, label: score, rank: range && range.matchScore > 0 ? "high" : "low"};
    });
  }, [benchmark, results]);

  useComponentEvents("CognitiveChart");
  useComponentEvents({component: "Results.Cognitive.Chart"});

  if(disabled) { return null; }
  if(legacy && scope === "dash") { return null; }
  if(data.length === 0) { return null; }

  return (
    <div className={style.container}>
      {showHeaders && (
        <div className={style.sectionHeading}>{translate("results.cognitive.breakdown.heading")}</div>
      )}
      <div className={style.p}>{translate("results.cognitive.breakdown.description", {survey_name: results.name})}</div>
      <div className={style.chart}>
        <div className={style.grid}>
          <div className={style.row}>
            {data.map(({active, label, rank}) => (
              <div
                key={label}
                className={[active && style.active, style[rank]].filter(Boolean).join(" ")}
              />
            ))}
          </div>
        </div>
        <div className={style.scale}>
          {data.map(({label}) => <div key={label}>{label}</div>)}
        </div>
      </div>
    </div>
  );
}
