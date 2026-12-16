import Component from "components/report/candidate";
import ComponentHandler from "support/component-handler";
import {
  mockAssessment,
  mockGenericAssessment,
  mockRjpAssessment,
  mockSettings,
  useBenchmarkFallback
} from "support/container/http";
import {mockOption} from "support/container/options";
import genericAssessment from "support/data/assessment/generic/completed";
import assessment from "support/data/assessment/personality/completed";
import rjpAssessment from "support/data/assessment/rjp/completed";
import useContainer from "support/hooks/use-container";

jest.mock("components/results/generic/conclusions", () => (() => <div className="mock">Generic Conclusions</div>));
jest.mock("components/results/personality/archetype/heading", () => (() => <div className="mock">Personality Archetype Heading</div>));
jest.mock("components/results/personality/archetype/tips", () => (() => <div className="mock">Personality Archetype Tips</div>));
jest.mock("components/results/personality/dimension/list", () => (() => <div className="mock">Personality Dimension List</div>));
jest.mock("components/results/personality/trait/list", () => (() => <div className="mock">Personality Traits</div>));
jest.mock("components/results/feedback", () => (() => <div className="mock">Feedback</div>));
jest.mock("components/results/rjp", () => (() => <div className="mock">RJP</div>));
jest.mock("components/status/redacted", () => (() => <div className="mock">Redacted</div>));

describe("Report.Candidate", () => {
  let component;

  useContainer();
  useBenchmarkFallback();

  it("renders generic component", async() => {
    container.assessmentID = genericAssessment.id;
    mockGenericAssessment(genericAssessment);
    mockOption("surveyType", "generic");
    component = await ComponentHandler.setup(Component);

    expect(component.tree).toMatchSnapshot();
  });

  it("renders rjp component", async() => {
    container.assessmentID = rjpAssessment.id;
    mockRjpAssessment(rjpAssessment);
    mockOption("surveyType", "rjp");
    component = await ComponentHandler.setup(Component);

    expect(component.tree).toMatchSnapshot();
  });

  it("renders component", async() => {
    container.assessmentID = assessment.id;
    mockAssessment(assessment);
    component = await ComponentHandler.setup(Component);

    expect(component.tree).toMatchSnapshot();
  });

  it("renders redacted message when the recommendation is redacted", async() => {
    container.assessmentID = assessment.id;
    mockSettings({redact_recommendation_after: 1000});
    mockAssessment({
      ...assessment,
      recommendation: {...assessment.recommendation, created_at: Date.now() - 1000000},
      recommendations: [{...assessment.recommendation, created_at: Date.now() - 1000000}]
    });
    component = await ComponentHandler.setup(Component);

    expect(component.findByText("Redacted")).toBeTruthy();
  });
});
