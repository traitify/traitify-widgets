import Component from "components/results";
import ComponentHandler from "support/component-handler";
import {
  mockAssessment,
  mockCognitiveAssessment,
  mockRjpAssessment,
  mockSettings,
  useBenchmarkFallback
} from "support/container/http";
import {mockOption} from "support/container/options";
import cognitive from "support/data/assessment/cognitive/completed";
import completed from "support/data/assessment/personality/completed";
import dimensionBased from "support/data/assessment/personality/dimension-based";
import financialRisk from "support/data/assessment/personality/financial-risk";
import typeBased from "support/data/assessment/personality/type-based";
import rjp from "support/data/assessment/rjp/completed";
import useContainer from "support/hooks/use-container";

jest.mock("components/report/attract", () => (() => <div className="mock">Attract</div>));
jest.mock("components/report/candidate", () => (() => <div className="mock">Candidate</div>));
jest.mock("components/report/employee", () => (() => <div className="mock">Employee</div>));
jest.mock("components/report/manager", () => (() => <div className="mock">Manager</div>));
jest.mock("components/results/cognitive", () => (() => <div className="mock">Cognitive</div>));
jest.mock("components/results/financial-risk", () => (() => <div className="mock">Financial Risk</div>));
jest.mock("components/results/rjp", () => (() => <div className="mock">RJP</div>));
jest.mock("components/status/redacted", () => (() => <div className="mock">Redacted</div>));

describe("Results", () => {
  let component;

  useContainer();
  useBenchmarkFallback();

  afterEach(() => {
    delete container.assessmentID;
  });

  describe("callbacks", () => {
    it("triggers initialization", async() => {
      await ComponentHandler.setup(Component);

      expect(container.listener.trigger).toHaveBeenCalledWith(
        "Results.initialized",
        undefined
      );
    });

    it("triggers update", async() => {
      component = await ComponentHandler.setup(Component);
      await component.update();

      expect(container.listener.trigger).toHaveBeenCalledWith(
        "Results.updated",
        undefined
      );
    });
  });

  it("renders candidate report", async() => {
    container.assessmentID = dimensionBased.id;

    mockAssessment(dimensionBased);
    mockOption("report", "candidate");
    component = await ComponentHandler.setup(Component);

    expect(component.tree).toMatchSnapshot();
  });

  it("renders cognitive results", async() => {
    container.assessmentID = cognitive.id;

    mockCognitiveAssessment(cognitive);
    mockOption("surveyType", "cognitive");
    component = await ComponentHandler.setup(Component);

    expect(component.tree).toMatchSnapshot();
  });

  it("renders dimension based results", async() => {
    container.assessmentID = dimensionBased.id;

    mockAssessment(dimensionBased);
    component = await ComponentHandler.setup(Component);

    expect(component.tree).toMatchSnapshot();
  });

  it("renders employee report", async() => {
    container.assessmentID = dimensionBased.id;

    mockAssessment(dimensionBased);
    mockOption("report", "employee");
    component = await ComponentHandler.setup(Component);

    expect(component.tree).toMatchSnapshot();
  });

  it("renders financial risk results", async() => {
    container.assessmentID = financialRisk.id;

    mockAssessment(financialRisk);
    component = await ComponentHandler.setup(Component);

    expect(component.tree).toMatchSnapshot();
  });

  it("renders manager report", async() => {
    container.assessmentID = dimensionBased.id;

    mockAssessment(dimensionBased);
    mockOption("report", "manager");
    component = await ComponentHandler.setup(Component);

    expect(component.tree).toMatchSnapshot();
  });

  it("renders attract report", async() => {
    container.assessmentID = typeBased.id;

    mockAssessment(typeBased);
    component = await ComponentHandler.setup(Component);

    expect(component.tree).toMatchSnapshot();
  });

  it("renders rjp results", async() => {
    container.assessmentID = rjp.id;

    mockRjpAssessment(rjp);
    mockOption("surveyType", "rjp");
    component = await ComponentHandler.setup(Component);

    expect(component.tree).toMatchSnapshot();
  });

  it("renders nothing if not ready", async() => {
    component = await ComponentHandler.setup(Component);

    expect(component.tree).toMatchSnapshot();
  });

  describe("redaction", () => {
    const withCreatedAt = (createdAt) => ({
      ...completed,
      recommendation: {...completed.recommendation, created_at: createdAt},
      recommendations: [{...completed.recommendation, created_at: createdAt}]
    });

    it("renders redacted message once redactRecommendationAfter has elapsed", async() => {
      container.assessmentID = completed.id;
      mockSettings({redact_recommendation_after: 1000});
      mockAssessment(withCreatedAt(Date.now() - 1000000));
      component = await ComponentHandler.setup(Component);

      expect(component.findByText("Redacted")).toBeTruthy();
    });

    it("renders results before redactRecommendationAfter has elapsed", async() => {
      container.assessmentID = completed.id;
      mockSettings({redact_recommendation_after: 1000000});
      mockAssessment(withCreatedAt(Date.now()));
      component = await ComponentHandler.setup(Component);

      expect(component.tree.children).not.toBeNull();
    });
  });
});
