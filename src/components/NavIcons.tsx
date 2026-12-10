import React from 'react';

export const NavHomeIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M4 11L12 4L20 11V19C20 19.6 19.6 20 19 20H5C4.4 20 4 19.6 4 19V11Z"
      fill="#DDD6FE"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <path
      d="M10 20V14H14V20"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const NavSearchIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <circle cx="11" cy="11" r="6" fill="#DBEAFE" stroke="currentColor" strokeWidth="2" />
    <path d="M16 16L20 20" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
  </svg>
);

export const NavScanIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M4 8V6C4 4.9 4.9 4 6 4H8M16 4H18C19.1 4 20 4.9 20 6V8M20 16V18C20 19.1 19.1 20 18 20H16M8 20H6C4.9 20 4 19.1 4 18V16"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
    />
    <path d="M12 8V16M8 12H16" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
  </svg>
);

export const NavShoppingIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M6 10H18L17 19H7L6 10Z"
      fill="#FCE7F3"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <path d="M9 10L11 5M15 10L13 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export const NavSettingsIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <circle cx="12" cy="12" r="4" fill="#FED7AA" stroke="currentColor" strokeWidth="2" />
    <path
      d="M12 3V5M12 19V21M3 12H5M19 12H21M5.6 5.6L7.1 7.1M16.9 16.9L18.4 18.4M18.4 5.6L16.9 7.1M7.1 16.9L5.6 18.4"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
    />
  </svg>
);
