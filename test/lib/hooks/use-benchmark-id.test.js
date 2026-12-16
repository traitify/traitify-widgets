import {createRef} from "react";
import useBenchmarkID from "lib/hooks/use-benchmark-id";
import useRecommendation from "lib/hooks/use-recommendation";
import ComponentHandler from "support/component-handler";
import {
  mockAssessment,
  mockRecommendation,
  useAssessment,
  useBenchmarkFallback
} from "support/container/http";
import assessment from "support/data/assessment/personality/completed";
import orderRecommendation from "support/data/recommendation/personality/completed";
import useContainer from "support/hooks/use-container";

describe("useBenchmarkID", () => {
  let benchmarkID;
  let recommendation;

  function Component() {
    benchmarkID.current = useBenchmarkID();
    recommendation.current = useRecommendation();

    return null;
  }

  useContainer({assessmentID: assessment.id});
  useBenchmarkFallback();
  useAssessment(assessment);

  beforeEach(() => {
    benchmarkID = createRef();
    recommendation = createRef();
  });

  it("returns the first recommendation", async() => {
    const component = await ComponentHandler.setup(Component);
    await component.update();

    expect(benchmarkID.current).toBe("benchmark-xyz");
    expect(recommendation.current).toEqual(expect.objectContaining({recommendation_id: "benchmark-xyz"}));
  });

  it("returns the assessment's default recommendation", async() => {
    const other = {...assessment.recommendation, recommendation_id: "other-xyz"};
    mockAssessment({
      ...assessment,
      recommendation: other,
      recommendations: [assessment.recommendation, other]
    });
    mockRecommendation(orderRecommendation, {benchmarkID: "other-xyz", profileID: "profile-xyz"});
    const component = await ComponentHandler.setup(Component);
    await component.update();

    expect(benchmarkID.current).toBe("other-xyz");
    expect(recommendation.current).toEqual(expect.objectContaining({recommendation_id: "other-xyz"}));
  });
});
