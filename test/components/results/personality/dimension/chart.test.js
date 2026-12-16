import Component from "components/results/personality/dimension/chart";
import ComponentHandler from "support/component-handler";
import {
  mockAssessment,
  mockGuide,
  useAssessment,
  useBenchmarkFallback,
  useGuide
} from "support/container/http";
import assessment from "support/data/assessment/personality/dimension-based";
import guide from "support/data/guide.json";
import useContainer from "support/hooks/use-container";

describe("PersonalityDimensionChart", () => {
  let component;

  useContainer({assessmentID: assessment.id});
  useBenchmarkFallback();
  useAssessment(assessment);
  useGuide(guide, {assessmentID: assessment.id});

  describe("callbacks", () => {
    it("triggers initialization", async() => {
      await ComponentHandler.setup(Component);

      expect(container.listener.trigger).toHaveBeenCalledWith(
        "PersonalityDimensionChart.initialized",
        undefined
      );
    });

    it("triggers update", async() => {
      component = await ComponentHandler.setup(Component);
      await component.update();

      expect(container.listener.trigger).toHaveBeenCalledWith(
        "PersonalityDimensionChart.updated",
        undefined
      );
    });
  });

  it("renders component", async() => {
    component = await ComponentHandler.setup(Component);

    expect(component.tree).toMatchSnapshot();
  });

  it("renders component without guide", async() => {
    mockGuide(null, {assessmentID: assessment.id});
    component = await ComponentHandler.setup(Component);

    expect(component.tree).toMatchSnapshot();
  });

  it("renders nothing if results not ready", async() => {
    mockAssessment(null);
    component = await ComponentHandler.setup(Component);

    expect(component.tree).toMatchSnapshot();
  });
});
