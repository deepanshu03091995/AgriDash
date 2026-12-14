export function Field({ label, htmlFor, error, required, children, hint }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="label">
        {label}
        {required && (
          <span className="ml-0.5 text-red-500" aria-hidden="true">
            *
          </span>
        )}
      </label>
      {children}
      {hint && !error && <p className="mt-1 text-xs text-slate-400">{hint}</p>}
      {error && (
        <p className="mt-1 text-xs font-medium text-red-600" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export function Input({ invalid, ...props }) {
  return <input className={`input ${invalid ? 'input-error' : ''}`} {...props} />;
}

export function Select({ options, placeholder = 'Select…', invalid, ...props }) {
  return (
    <select className={`input ${invalid ? 'input-error' : ''}`} {...props}>
      <option value="">{placeholder}</option>
      {options.map((o) => {
        const value = typeof o === 'object' ? o.value : o;
        const label = typeof o === 'object' ? o.label : o;
        return (
          <option key={value} value={value}>
            {label}
          </option>
        );
      })}
    </select>
  );
}

export function Textarea({ invalid, rows = 3, ...props }) {
  return <textarea rows={rows} className={`input ${invalid ? 'input-error' : ''}`} {...props} />;
}
