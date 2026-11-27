import React from 'react';

export function Instagram({ className, size = 24, ...props }: React.ComponentProps<'svg'> & { size?: number | string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      {...props}
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

export function Youtube({ className, size = 24, ...props }: React.ComponentProps<'svg'> & { size?: number | string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      {...props}
    >
      <path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.33z" />
      <polygon points="9.75 15.02 15.5 11.75 9.75 8.48 9.75 15.02" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function Spotify({ className, size = 24, ...props }: React.ComponentProps<'svg'> & { size?: number | string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      {...props}
    >
      <path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm5.494 17.306c-.216.353-.674.467-1.027.251-2.813-1.718-6.354-2.107-10.526-1.155-.403.092-.806-.16-.898-.563-.092-.403.16-.806.563-.898 4.567-1.042 8.482-.601 11.637 1.338.353.216.467.674.251 1.027zm1.467-3.26c-.272.441-.849.58-1.29.308-3.22-1.979-8.128-2.551-11.936-1.395-.498.151-1.023-.136-1.174-.634-.151-.498.136-1.023.634-1.174 4.356-1.322 9.775-.684 13.458 1.58.441.272.58.849.308 1.291zm.126-3.41c-3.861-2.293-10.229-2.504-13.916-1.385-.593.18-1.222-.158-1.402-.751-.18-.593.158-1.222.751-1.402 4.24-1.287 11.276-1.037 15.719 1.599.533.316.708 1.008.392 1.541-.316.533-1.008.708-1.541.392z" />
    </svg>
  );
}

export function Tiktok({ className, size = 24, ...props }: React.ComponentProps<'svg'> & { size?: number | string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      {...props}
    >
      <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 2.78-1.15 5.54-3.33 7.33-1.95 1.61-4.66 2.12-7.14 1.56-2.53-.55-4.65-2.27-5.62-4.67-1.11-2.73-.66-6.05 1.17-8.32 1.73-2.16 4.62-3.04 7.27-2.48.16.03.32.08.48.13V14.3c-1.49-.32-3.14-.13-4.43.76-1.37.95-1.95 2.82-1.39 4.38.54 1.51 2.21 2.45 3.8 2.29 1.46-.14 2.65-1.14 3.12-2.52.27-.79.33-1.64.33-2.48V.02z" />
    </svg>
  );
}
