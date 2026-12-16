import PropTypes from "prop-types";
import useLoadedValue from "lib/hooks/use-loaded-value";
import useOption from "lib/hooks/use-option";
import {resultsBenchmarkQuery} from "lib/recoil";

function Theme({children, className: _className = null}) {
  const benchmark = useLoadedValue(resultsBenchmarkQuery);
  const colorScheme = useOption("colorScheme") || "light";
  const className = [
    "traitify--container",
    `traitify--color-scheme-${colorScheme}`,
    _className
  ].filter(Boolean).join(" ");

  // NOTE: Benchmark colors only exist at runtime, so they're passed to the theme as variables
  const style = benchmark ? ["High", "Medium", "Low"].reduce((variables, level) => {
    const color = benchmark[`hexColor${level}`];
    if(!color) { return variables; }

    return {...variables, [`--private-traitify-data-rank-${level.toLowerCase()}`]: color};
  }, {}) : undefined;

  return <div className={className} style={style}>{children}</div>;
}

Theme.propTypes = {children: PropTypes.node.isRequired, className: PropTypes.string};

export default Theme;
