import React from 'react';

function Button({ children, variant = 'primary', className = '', ...props }) {
  return <button className={`app-button app-button-${variant} ${className}`.trim()} {...props}>{children}</button>;
}

export default Button;
