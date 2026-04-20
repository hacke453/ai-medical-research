import PropTypes from "prop-types";

export function StructuredContextForm({ context, onChange }) {
  const handleFieldChange = (event) => {
    const { name, value } = event.target;
    onChange({ ...context, [name]: value });
  };

  return (
    <section className="context-panel">
      <h2>Patient Context</h2>
      <p className="helper-text">
        Add structured context once. Follow-up questions reuse this automatically.
      </p>

      <label>
        Patient Name
        <input
          name="patientName"
          value={context.patientName}
          onChange={handleFieldChange}
          placeholder="John Smith"
        />
      </label>

      <label>
        Disease of Interest
        <input
          name="disease"
          value={context.disease}
          onChange={handleFieldChange}
          placeholder="Parkinson's disease"
        />
      </label>

      <label>
        Additional Query (Intent)
        <input
          name="additionalQuery"
          value={context.additionalQuery}
          onChange={handleFieldChange}
          placeholder="Deep Brain Stimulation"
        />
      </label>

      <label>
        Location (Optional)
        <input
          name="location"
          value={context.location}
          onChange={handleFieldChange}
          placeholder="Toronto, Canada"
        />
      </label>
    </section>
  );
}

StructuredContextForm.propTypes = {
  context: PropTypes.shape({
    patientName: PropTypes.string,
    disease: PropTypes.string,
    additionalQuery: PropTypes.string,
    location: PropTypes.string
  }).isRequired,
  onChange: PropTypes.func.isRequired
};
