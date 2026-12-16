import Component from "components/results/cognitive/chart";
import ComponentHandler from "support/component-handler";
import {
  mockBenchmark,
  mockCognitiveAssessment,
  mockRecommendation,
  mockSettings,
  useCognitiveAssessment
} from "support/container/http";
import {mockOption, useOptions} from "support/container/options";
import assessment from "support/data/assessment/cognitive/completed";
import {data as benchmark} from "support/data/benchmark";
import useContainer from "support/hooks/use-container";

describe("Results.CognitiveChart", () => {
  let component;

  useContainer({assessmentID: assessment.id});
  useCognitiveAssessment(assessment);
  useOptions({surveyType: "cognitive"});

  describe("callbacks", () => {
    it("triggers initialization", async() => {
      await ComponentHandler.setup(Component);

      expect(container.listener.trigger).toHaveBeenCalledWith(
        "CognitiveChart.initialized",
        undefined
      );
    });

    it("triggers update", async() => {
      component = await ComponentHandler.setup(Component);
      await component.update();

      expect(container.listener.trigger).toHaveBeenCalledWith(
        "CognitiveChart.updated",
        undefined
      );
    });
  });

  it("renders component", async() => {
    component = await ComponentHandler.setup(Component);

    expect(component.tree).toMatchSnapshot();
  });

  it("renders component if legacy enabled outside dash", async() => {
    mockSettings({show_legacy_cognitive_results: true});
    component = await ComponentHandler.setup(Component);

    expect(component.tree).toMatchSnapshot();
  });

  it("renders nothing if disabled", async() => {
    mockOption("disabledComponents", ["CognitiveChart"]);
    component = await ComponentHandler.setup(Component);

    expect(component.tree).toMatchSnapshot();
  });

  it("renders nothing if legacy enabled in dash", async() => {
    mockOption("disabledComponentsScope", "dash");
    mockSettings({show_legacy_cognitive_results: true});
    component = await ComponentHandler.setup(Component);

    expect(component.tree).toMatchSnapshot();
  });

  describe("benchmark", () => {
    const surveyID = "b7bed700-8099-4ec9-814d-66aaa4bcc8df";
    const range = (minScore, maxScore, matchScore) => ({
      dimensionId: surveyID,
      id: `range-${minScore}-${maxScore}`,
      matchScore,
      maxScore,
      minScore
    });
    const cells = () => component.instance.findAll((node) => (
      node.type === "div" && /\b(high|low|other)\b/.test(node.props.className || "")
    ));
    const ranks = () => cells().map((node) => node.props.className.match(/\b(high|low|other)\b/)[1]);
    const containerStyle = () => component.tree.props.style;
    const testID = "3f4b2c1a-8d7e-4b6a-9c5d-2e1f0a9b8c7d";

    beforeEach(() => {
      container.benchmarkID = benchmark.benchmarkId;
      container.profileID = "profile-xyz";
      mockCognitiveAssessment(
        {...assessment, id: testID, surveyId: surveyID},
        {id: testID, mockRecommendation: false}
      );
      mockRecommendation({
        prerequisites: {
          cognitive: {
            isSkipped: false,
            status: "COMPLETE",
            surveyId: surveyID,
            surveyName: assessment.name,
            testId: testID
          },
          external: [],
          personality: null
        }
      });
    });

    afterEach(() => {
      delete container.benchmarkID;
      delete container.profileID;
    });

    it("colors cells with a match score high and the rest low", async() => {
      mockBenchmark({
        ...benchmark,
        dimensionRanges: [
          ...benchmark.dimensionRanges,
          range(1, 3, 0),
          range(4, 7, 10),
          range(8, 9, 100)
        ]
      });
      component = await ComponentHandler.setup(Component);

      expect(containerStyle()).toEqual({
        "--private-traitify-data-rank-high": benchmark.hexColorHigh,
        "--private-traitify-data-rank-low": benchmark.hexColorLow,
        "--private-traitify-data-rank-medium": benchmark.hexColorMedium
      });
      expect(ranks()).toEqual(["low", "low", "low", "high", "high", "high", "high", "high", "high", "low"]);
      expect(cells()[3].props.className).toContain("active");
      expect(component.tree).toMatchSnapshot();
    });

    it("renders gray if benchmark has no ranges for the survey", async() => {
      mockBenchmark(benchmark);
      component = await ComponentHandler.setup(Component);

      expect(container.http.fetch).toHaveBeenCalledWith(
        expect.stringContaining("/recommendations/graphql"),
        expect.anything()
      );
      expect(ranks()).toEqual(Array(10).fill("other"));
    });
  });

  it("renders gray without a benchmark", async() => {
    component = await ComponentHandler.setup(Component);

    expect(component.instance.findAll((node) => (
      node.type === "div" && /\bother\b/.test(node.props.className || "")
    ))).toHaveLength(10);
  });

  it("renders nothing if results not ready", async() => {
    mockCognitiveAssessment(null);
    component = await ComponentHandler.setup(Component);

    expect(component.tree).toMatchSnapshot();
  });
});
