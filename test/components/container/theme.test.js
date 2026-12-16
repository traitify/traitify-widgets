import ComponentHandler from "support/component-handler";
import {
  mockAssessment,
  mockBenchmark,
  mockCognitiveAssessment,
  mockRecommendation
} from "support/container/http";
import assessment from "support/data/assessment/cognitive/completed";
import personalityIncomplete from "support/data/assessment/personality/incomplete";
import {data as benchmark} from "support/data/benchmark";
import useContainer from "support/hooks/use-container";

function Component() { return <div />; }

describe("Container.Theme", () => {
  const surveyID = "b7bed700-8099-4ec9-814d-66aaa4bcc8df";
  const testID = "3f4b2c1a-8d7e-4b6a-9c5d-2e1f0a9b8c7d";
  const benchmarkRequested = () => container.http.fetch.mock.calls.some(([url, options]) => (
    url.includes("/recommendations/graphql") && options.body.includes("getDimensionRangeBenchmark")
  ));
  const setup = ({completed, personality = null, skipped = false}) => {
    mockCognitiveAssessment(
      {...assessment, completed, id: testID, isSkipped: skipped, surveyId: surveyID},
      {id: testID, mockRecommendation: false}
    );
    if(personality) { mockAssessment(personality, {mockRecommendation: false}); }
    mockRecommendation({
      prerequisites: {
        cognitive: {
          isSkipped: skipped,
          status: completed ? "COMPLETE" : "INCOMPLETE",
          surveyId: surveyID,
          surveyName: assessment.name,
          testId: testID
        },
        external: [],
        personality: personality && {
          assessmentId: personality.id,
          isSkipped: false,
          status: personality.completed_at ? "COMPLETE" : "INCOMPLETE",
          surveyId: personality.deck_id,
          surveyName: personality.deck_name
        }
      }
    });
  };
  let component;

  useContainer();

  beforeEach(() => {
    container.benchmarkID = benchmark.benchmarkId;
    container.profileID = "profile-xyz";
    mockBenchmark(benchmark);
  });

  afterEach(() => {
    delete container.benchmarkID;
    delete container.profileID;
  });

  it("sets benchmark colors once results are showing", async() => {
    setup({completed: true});
    component = await ComponentHandler.setup(Component);

    expect(benchmarkRequested()).toBe(true);
    expect(component.tree.props.style).toEqual({
      "--private-traitify-data-rank-high": benchmark.hexColorHigh,
      "--private-traitify-data-rank-low": benchmark.hexColorLow,
      "--private-traitify-data-rank-medium": benchmark.hexColorMedium
    });
  });

  it("skips the benchmark while the survey is in progress", async() => {
    setup({completed: false});
    component = await ComponentHandler.setup(Component);

    expect(benchmarkRequested()).toBe(false);
    expect(component.tree.props.style).toBeUndefined();
  });

  it("skips the benchmark until every assessment in the order is done", async() => {
    setup({completed: true, personality: personalityIncomplete});
    component = await ComponentHandler.setup(Component);

    expect(benchmarkRequested()).toBe(false);
    expect(component.tree.props.style).toBeUndefined();
  });

  it("skips the benchmark when the order is skipped", async() => {
    setup({completed: true, skipped: true});
    component = await ComponentHandler.setup(Component);

    expect(benchmarkRequested()).toBe(false);
    expect(component.tree.props.style).toBeUndefined();
  });

  it("skips the benchmark without a benchmark ID", async() => {
    delete container.benchmarkID;
    component = await ComponentHandler.setup(Component);

    expect(benchmarkRequested()).toBe(false);
    expect(component.tree.props.style).toBeUndefined();
  });
});
