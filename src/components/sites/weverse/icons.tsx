import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement>;

/** IllitOne wordmark logo (viewBox="0 0 114 24") */
export function WeverseWordmarkIcon(props: IconProps) {
  return (
    <svg
      viewBox="0 0 114 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      {...props}
    >
      <circle cx="9.5" cy="12" r="7.5" fill="#00CBD5" />
      <path
        d="M7.5 8.5V15.5M10.8 10L12.3 8.5V15.5"
        stroke="#FFFFFF"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <text
        x="21"
        y="18.2"
        fontFamily="system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
        fontSize="18.5"
        fontWeight="900"
        letterSpacing="-0.5"
        fill="currentColor"
      >
        Illit
        <tspan fill="#00CBD5">One</tspan>
      </text>
    </svg>
  );
}

/** Hamburger Menu (SvgIcMenuMedium, 24x24) */
export function MenuIcon(props: IconProps) {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      {...props}
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M3.59961 5.0001C3.59961 4.50304 4.00255 4.1001 4.49961 4.1001H19.4996C19.9967 4.1001 20.3996 4.50304 20.3996 5.0001C20.3996 5.49715 19.9967 5.9001 19.4996 5.9001H4.49961C4.00255 5.9001 3.59961 5.49715 3.59961 5.0001ZM3.59961 12.0001C3.59961 11.503 4.00255 11.1001 4.49961 11.1001H19.4996C19.9967 11.1001 20.3996 11.503 20.3996 12.0001C20.3996 12.4972 19.9967 12.9001 19.4996 12.9001H4.49961C4.00255 12.9001 3.59961 12.4972 3.59961 12.0001ZM3.59961 19.0001C3.59961 18.503 4.00255 18.1001 4.49961 18.1001H19.4996C19.9967 18.1001 20.3996 18.503 20.3996 19.0001C20.3996 19.4972 19.9967 19.9001 19.4996 19.9001H4.49961C4.00255 19.9001 3.59961 19.4972 3.59961 19.0001Z"
        fill="currentColor"
      />
    </svg>
  );
}

/** DM Paper Plane (SvgIcMessageMedium, 24x24) */
export function DmMessageIcon(props: IconProps) {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      {...props}
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M2.63833 8.1739C0.933497 6.46871 2.17057 3.59542 4.55655 3.6001L19.4551 3.62932C21.578 3.63348 22.8829 5.97723 21.713 7.7713L13.624 20.1762C12.3239 22.1698 9.23754 21.6249 8.72518 19.2882L7.36841 13.1003C7.33273 12.9376 7.25077 12.7873 7.13108 12.6676L2.63833 8.1739ZM4.55302 5.4001C3.74027 5.39851 3.36396 6.35384 3.91125 6.90125L8.35624 11.3472L14.5725 8.00014C15.0101 7.7645 15.556 7.92826 15.7916 8.36591C16.0272 8.80356 15.8635 9.34937 15.4258 9.58501L9.17801 12.949L10.4834 18.9026C10.6505 19.6648 11.6797 19.8624 12.1162 19.193L20.2052 6.78812C20.5804 6.21281 20.1739 5.43073 19.4515 5.42932L4.55302 5.4001Z"
        fill="currentColor"
      />
    </svg>
  );
}

/** Guest User Profile Icon (SvgIcUserGuestMedium, 24x24) */
export function UserGuestIcon(props: IconProps) {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      {...props}
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M12 6.16992C14.0213 6.16992 15.66 7.80882 15.6602 9.83008C15.66 11.8513 14.0213 13.4902 12 13.4902C9.97883 13.4901 8.33998 11.8512 8.33984 9.83008C8.33997 7.8089 9.97882 6.17005 12 6.16992ZM12 7.9707C10.9729 7.97083 10.1408 8.80301 10.1406 9.83008C10.1408 10.8571 10.9729 11.6903 12 11.6904C13.0272 11.6904 13.8602 10.8572 13.8604 9.83008C13.8602 8.80294 13.0272 7.9707 12 7.9707Z"
        fill="currentColor"
      />
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M12 2.09961C17.4676 2.09961 21.9004 6.53238 21.9004 12C21.9004 17.4676 17.4676 21.9004 12 21.9004C6.53238 21.9004 2.09961 17.4676 2.09961 12C2.09961 6.53238 6.53238 2.09961 12 2.09961ZM12.0098 16.3398C10.8474 16.3398 9.68288 16.4668 8.52539 16.7227L8.11328 16.8281C7.33572 17.0535 6.78335 17.3872 6.37207 17.8223C7.82939 19.2312 9.81269 20.0996 12 20.0996C14.1933 20.0996 16.1812 19.2263 17.6396 17.8105C17.1649 17.3101 16.4986 16.945 15.4932 16.7227L15.0586 16.6328C14.0448 16.437 13.0266 16.3399 12.0098 16.3398ZM12 3.90039C7.52649 3.90039 3.90039 7.52649 3.90039 12C3.90039 13.6346 4.38607 15.155 5.21875 16.4277C5.91578 15.7536 6.79828 15.3026 7.86621 15.0303L8.13672 14.9658C9.41995 14.6821 10.7148 14.5391 12.0098 14.5391C13.1428 14.5391 14.2754 14.6489 15.4004 14.8662L15.8818 14.9658C17.0736 15.2294 18.0388 15.6922 18.7891 16.4141C19.6165 15.144 20.0996 13.6289 20.0996 12C20.0996 7.52649 16.4735 3.90039 12 3.90039Z"
        fill="currentColor"
      />
    </svg>
  );
}

/** Add / Search Communities Squircle + (SvgIcAddToCommunitySpecialLight, 24x24) */
export function AddCommunityIcon(props: IconProps) {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      {...props}
    >
      <path
        d="M0.5 12.0012C0.5 7.72718 1.33466 4.89374 3.11359 3.11481C4.89252 1.33588 7.72595 0.501221 12 0.501221C16.274 0.501221 19.1075 1.33588 20.8864 3.11481C22.6653 4.89374 23.5 7.72718 23.5 12.0012C23.5 16.2753 22.6653 19.1087 20.8864 20.8876C19.1075 22.6666 16.274 23.5012 12 23.5012C7.72595 23.5012 4.89252 22.6666 3.11359 20.8876C1.33466 19.1087 0.5 16.2753 0.5 12.0012Z"
        stroke="currentColor"
        strokeOpacity="0.2"
      />
      <path
        d="M11.9993 7.60132C12.4964 7.6013 12.8993 8.00423 12.8994 8.50129L12.8994 11.1013H15.4996C15.9967 11.1013 16.3996 11.5042 16.3996 12.0013C16.3996 12.4983 15.9967 12.9013 15.4996 12.9013H12.8995L12.8996 15.5013C12.8996 15.9983 12.4967 16.4013 11.9996 16.4013C11.5026 16.4013 11.0996 15.9984 11.0996 15.5013L11.0995 12.9013H8.49961C8.00255 12.9013 7.59961 12.4983 7.59961 12.0013C7.59961 11.5042 8.00255 11.1013 8.49961 11.1013H11.0994L11.0994 8.50135C11.0993 8.00429 11.5023 7.60133 11.9993 7.60132Z"
        fill="currentColor"
      />
    </svg>
  );
}

/** IllitOne Shop Squircle (24x24) */
export function ShopSquircleIcon(props: IconProps) {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      {...props}
    >
      <path
        d="M0 12.0012C0 3.36132 3.3601 0.0012207 12 0.0012207C20.6399 0.0012207 24 3.36132 24 12.0012C24 20.6411 20.6399 24.0012 12 24.0012C3.3601 24.0012 0 20.6411 0 12.0012Z"
        fill="currentColor"
      />
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M10.2458 7.16506C10.1854 7.16506 10.1375 7.11368 10.1454 7.05381C10.2704 6.10106 11.0951 5.3651 12.0939 5.3651C13.0926 5.3651 13.9174 6.10106 14.0424 7.05381C14.0502 7.11368 14.0023 7.16506 13.9419 7.16506H10.2458ZM15.4323 7.06538C15.4364 7.12093 15.482 7.16506 15.5377 7.16506H18.2592C18.5627 7.16506 18.8087 7.41109 18.8087 7.71458L18.8087 15.6826C18.8087 17.379 17.4334 18.7543 15.737 18.7543H8.44179C6.74535 18.7543 5.37012 17.379 5.37012 15.6826V7.71458C5.37012 7.41109 5.61615 7.16506 5.91964 7.16506H8.65004C8.70575 7.16506 8.75138 7.12093 8.75542 7.06538C8.88004 5.35189 10.3271 4 12.0939 4C13.8606 4 15.3077 5.35189 15.4323 7.06538ZM12 10.3C12.34 10.3 12.63 10.51 12.74 10.84L13.12 11.98H14.32C14.95 11.98 15.21 12.79 14.7 13.16L13.73 13.86L14.1 15C14.3 15.6 13.61 16.1 13.1 15.73L12 14.93L10.9 15.73C10.39 16.1 9.7 15.6 9.9 15L10.27 13.86L9.3 13.16C8.79 12.79 9.05 11.98 9.68 11.98H10.88L11.26 10.84C11.37 10.51 11.66 10.3 12 10.3Z"
        fill="white"
      />
    </svg>
  );
}

/** Jelly Shop Squircle (SvgIcJellyFillDefaultMedium, 24x24) */
export function JellySquircleIcon(props: IconProps) {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      {...props}
    >
      <path
        d="M0 12.0012C0 3.36132 3.3601 0.0012207 12 0.0012207C20.6399 0.0012207 24 3.36132 24 12.0012C24 20.6411 20.6399 24.0012 12 24.0012C3.3601 24.0012 0 20.6411 0 12.0012Z"
        fill="currentColor"
      />
      <path
        d="M13.2071 5.32275C14.9543 4.70762 16.8386 5.7955 17.1795 7.61623L17.2194 7.82909C17.346 8.50563 17.7 9.11863 18.2225 9.5666L18.3869 9.70756C19.7933 10.9132 19.7933 13.0889 18.3869 14.2945L18.2225 14.4355C17.7 14.8834 17.346 15.4964 17.2194 16.173L17.1795 16.3858C16.8386 18.2066 14.9543 19.2945 13.2071 18.6793L13.0028 18.6074C12.3536 18.3788 11.6457 18.3788 10.9965 18.6074L10.7922 18.6793C9.04497 19.2945 7.16072 18.2066 6.8198 16.3858L6.77994 16.173C6.65327 15.4964 6.29935 14.8834 5.77679 14.4355L5.61237 14.2945C4.20603 13.0889 4.20603 10.9132 5.61237 9.70756L5.77679 9.56661C6.29935 9.11863 6.65327 8.50563 6.77994 7.82909L6.8198 7.61623C7.16072 5.7955 9.04497 4.70762 10.7922 5.32275L10.9965 5.39466C11.6457 5.62323 12.3536 5.62323 13.0028 5.39466L13.2071 5.32275Z"
        fill="white"
      />
      <path
        d="M12.2882 8.60793C12.2882 8.08169 12.6593 7.69263 13.177 7.69263C13.6947 7.69263 14.0775 8.0699 14.0775 8.60793V12.6689C14.0775 14.5338 13.1317 15.8489 11.2643 15.8489C10.308 15.8489 8.90039 15.5167 8.90039 14.3956C8.90039 13.9154 9.18191 13.5832 9.64268 13.5832C10.1825 13.5832 10.4303 14.0869 11.0724 14.0869C12.0066 14.0869 12.2882 13.4803 12.2882 12.6679V8.60793Z"
        fill="currentColor"
      />
    </svg>
  );
}

/** External Link (SvgIcLinkMedium, 20x20) */
export function ExternalLinkIcon(props: IconProps) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      {...props}
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M11.6436 3.49644C11.6436 2.99938 11.2406 2.59644 10.7436 2.59644H5.49961C3.89798 2.59644 2.59961 3.89481 2.59961 5.49644V18.4964C2.59961 20.0981 3.89798 21.3964 5.49961 21.3964H18.4996C20.1012 21.3964 21.3996 20.0981 21.3996 18.4964V13.3011C21.3996 12.8041 20.9967 12.4011 20.4996 12.4011C20.0026 12.4011 19.5996 12.8041 19.5996 13.3011V18.4964C19.5996 19.1039 19.1071 19.5964 18.4996 19.5964H5.49961C4.8921 19.5964 4.39961 19.1039 4.39961 18.4964V5.49644C4.39961 4.88892 4.8921 4.39644 5.49961 4.39644H10.7436C11.2406 4.39644 11.6436 3.99349 11.6436 3.49644Z"
        fill="currentColor"
      />
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M21.1419 2.86965C21.4902 3.22431 21.485 3.79414 21.1303 4.14239L10.7537 14.3315C10.3991 14.6797 9.82923 14.6745 9.48098 14.3199C9.13272 13.9652 9.13792 13.3954 9.49258 13.0471L19.8692 2.85805C20.2238 2.5098 20.7937 2.51499 21.1419 2.86965Z"
        fill="currentColor"
      />
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M20.4996 2.6001C20.9967 2.6001 21.3996 3.00304 21.3996 3.5001V9.0001C21.3996 9.49715 20.9967 9.9001 20.4996 9.9001C20.0026 9.9001 19.5996 9.49715 19.5996 9.0001L19.5996 4.4001L14.9996 4.4001C14.5026 4.4001 14.0996 3.99715 14.0996 3.5001C14.0996 3.00304 14.5026 2.6001 14.9996 2.6001L20.4996 2.6001Z"
        fill="currentColor"
      />
    </svg>
  );
}

/** Carousel Left Arrow (SvgIcArrowLeftMedium) */
export function ArrowLeftIcon(props: IconProps) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      {...props}
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M15.636 3.3637C15.9875 3.71517 15.9875 4.28502 15.636 4.63649L8.2724 12.0001L15.636 19.3637C15.9875 19.7152 15.9875 20.285 15.636 20.6365C15.2845 20.988 14.7147 20.988 14.3632 20.6365L6.36321 12.6365C6.01174 12.285 6.01174 11.7152 6.36321 11.3637L14.3632 3.3637C14.7147 3.01223 15.2845 3.01223 15.636 3.3637Z"
        fill="currentColor"
      />
    </svg>
  );
}

/** Carousel Right Arrow (SvgIcArrowRight) */
export function ArrowRightIcon(props: IconProps) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      {...props}
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M8.36399 3.3637C8.01252 3.71517 8.01252 4.28502 8.36399 4.63649L15.7276 12.0001L8.36399 19.3637C8.01252 19.7152 8.01252 20.285 8.36399 20.6365C8.71547 20.988 9.28531 20.988 9.63679 20.6365L17.6368 12.6365C17.9883 12.285 17.9883 11.7152 17.6368 11.3637L9.63679 3.3637C9.28531 3.01223 8.71547 3.01223 8.36399 3.3637Z"
        fill="currentColor"
      />
    </svg>
  );
}

/** DM Refresh Icon (SvgIcRefreshMedium) */
export function RefreshIcon(props: IconProps) {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      {...props}
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M20.5914 9.18037C21.0885 9.18037 21.4914 8.77743 21.4914 8.28037V4.28037C21.4914 3.78331 21.0885 3.38037 20.5914 3.38037C20.0944 3.38037 19.6914 3.78331 19.6914 4.28037V7.38037H16.5914C16.0944 7.38037 15.6914 7.78331 15.6914 8.28037C15.6914 8.77743 16.0944 9.18037 16.5914 9.18037H20.5914Z"
        fill="currentColor"
      />
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M12.0006 3.9001C15.2808 3.9001 18.1075 5.84998 19.3813 8.65772L21.0205 7.91409C19.4657 4.48681 16.0128 2.1001 12.0006 2.1001C6.53297 2.1001 2.10059 6.53248 2.10059 12.0001C2.10059 17.4677 6.53297 21.9001 12.0006 21.9001C17.338 21.9001 21.6886 17.6766 21.8931 12.3889C21.9123 11.8922 21.5252 11.474 21.0285 11.4548C20.5319 11.4355 20.1136 11.8226 20.0944 12.3193C19.9271 16.6445 16.3672 20.1001 12.0006 20.1001C7.52708 20.1001 3.90059 16.4736 3.90059 12.0001C3.90059 7.52659 7.52708 3.9001 12.0006 3.9001Z"
        fill="currentColor"
      />
    </svg>
  );
}

/** View All Next Arrow (SvgIcNextMedium, 16x16) */
export function NextArrowIcon(props: IconProps) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      {...props}
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M21.0372 11.3638C21.3886 11.7152 21.3886 12.2851 21.0372 12.6365L13.8372 19.8365C13.4857 20.188 12.9159 20.188 12.5644 19.8365C12.2129 19.4851 12.2129 18.9152 12.5644 18.5638L18.228 12.9001L3.60078 12.9001C3.10372 12.9001 2.70078 12.4972 2.70078 12.0001C2.70078 11.5031 3.10372 11.1001 3.60078 11.1001L18.228 11.1001L12.5644 5.43654C12.2129 5.08507 12.2129 4.51522 12.5644 4.16375C12.9159 3.81228 13.4857 3.81228 13.8372 4.16375L21.0372 11.3638Z"
        fill="currentColor"
      />
    </svg>
  );
}

/** Footer SNS — X (SvgIcSocialXMedium) */
export function SocialXIcon(props: IconProps) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      {...props}
    >
      <path
        d="M17.0899 4.00122H19.8042L13.8743 10.7787L20.8503 20.0012H15.3882L11.11 14.4078L6.21485 20.0012H3.49895L9.84152 12.752L3.14941 4.00122H8.75023L12.6173 9.11384L17.0899 4.00122ZM16.1373 18.3766H17.6413L7.933 5.5405H6.31905L16.1373 18.3766Z"
        fill="currentColor"
      />
    </svg>
  );
}

/** Footer SNS — YouTube (SvgIcSocialYoutubeMedium) */
export function SocialYoutubeIcon(props: IconProps) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      {...props}
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M20.7922 4.59618C21.7609 4.85548 22.5221 5.61672 22.7814 6.5854H22.7796C23.25 8.33939 23.25 12.0011 23.25 12.0011C23.25 12.0011 23.25 15.6628 22.7796 17.4168C22.5203 18.3855 21.759 19.1467 20.7903 19.406C19.0363 19.8765 12 19.8765 12 19.8765C12 19.8765 4.96366 19.8765 3.20966 19.406C2.24099 19.1467 1.47975 18.3855 1.22045 17.4168C0.75 15.6628 0.75 12.0011 0.75 12.0011C0.75 12.0011 0.75 8.33939 1.22045 6.5854C1.47975 5.61672 2.24099 4.85548 3.20966 4.59618C4.96366 4.12573 12 4.12573 12 4.12573C12 4.12573 19.0363 4.12573 20.7922 4.59618ZM15.5973 12.0013L9.75 15.376V8.62671L15.5973 12.0013Z"
        fill="#FF0000"
      />
    </svg>
  );
}

/** Footer SNS — TikTok (SvgIcSocialTiktokMedium) */
export function SocialTiktokIcon(props: IconProps) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      {...props}
    >
      <path
        d="M18.0071 6.66007C17.8826 6.59487 17.7613 6.52369 17.6436 6.44629C17.3017 6.21783 16.9884 5.94855 16.7103 5.64444C16.0143 4.8391 15.7544 4.02206 15.6586 3.45016H15.6625C15.5826 2.97532 15.6155 2.66821 15.6207 2.66821H12.4504V15.0641C12.4504 15.2306 12.4504 15.3951 12.4435 15.5576C12.4435 15.5778 12.4415 15.5965 12.4405 15.6184C12.4405 15.6273 12.4405 15.6365 12.4386 15.646V15.6529C12.3706 16.5561 11.8629 17.3659 11.0841 17.8134C10.6844 18.0433 10.2323 18.164 9.7723 18.1633C8.29506 18.1633 7.09791 16.9453 7.09791 15.4412C7.09791 13.937 8.29506 12.719 9.7723 12.719C10.0519 12.7188 10.3298 12.7633 10.5956 12.8509L10.5995 9.58677C8.96796 9.37374 7.32237 9.86028 6.06148 10.9292C5.51508 11.4092 5.05557 11.9821 4.70386 12.622C4.56996 12.8554 4.06516 13.7929 4.00388 15.3145C3.96548 16.1781 4.22194 17.073 4.34427 17.4428V17.4505C4.42106 17.6683 4.71912 18.4114 5.20496 19.0378C5.59655 19.5403 6.05926 19.9818 6.57834 20.3479V20.3401L6.58597 20.3479C8.1208 21.4023 9.82251 21.3331 9.82251 21.3331C10.1171 21.3212 11.1038 21.3331 12.2244 20.7961C13.4674 20.2008 14.175 19.3138 14.175 19.3138C14.6271 18.7837 14.9864 18.18 15.238 17.5277C15.525 16.7651 15.6207 15.8506 15.6207 15.485V8.90885C15.6591 8.93224 16.1715 9.27469 16.1715 9.27469C16.1715 9.27469 16.9094 9.75301 18.061 10.0643C18.887 10.2861 20 10.3326 20 10.3326V7.15034C19.6101 7.19315 18.8176 7.06871 18.0071 6.66007Z"
        fill="currentColor"
      />
    </svg>
  );
}

/** Footer SNS — Weibo (SvgIcSocialWeiboMedium) */
export function SocialWeiboIcon(props: IconProps) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 20 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      {...props}
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M14.8304 9.48891C14.8781 9.50814 14.9285 9.52849 14.9788 9.55366C16.4002 9.78762 17.4509 11.0047 17.4748 12.4451C17.4748 14.9401 13.9276 18.0938 8.40901 18.0938C4.20498 18.0938 0 15.9914 0 12.7064C0 10.9994 1.18241 8.89689 3.02161 7.0577C5.51856 4.42958 8.53826 3.37643 9.59142 4.42958C10.0702 5.14517 10.0702 6.07882 9.59142 6.7944C9.46026 7.31907 10.117 7.05674 10.117 7.05674C12.0884 6.13665 13.9276 6.13665 14.5844 7.05674C14.9788 7.58235 14.8467 8.2401 14.5844 9.02805C14.4784 9.34679 14.6299 9.40797 14.8304 9.48891ZM1.97038 13.3632C2.23366 15.5969 5.1241 17.1737 8.40901 16.7793C11.6939 16.3858 14.1909 14.4154 14.0578 12.312C13.7945 10.0783 10.9041 8.50147 7.61913 8.89593C4.20403 9.15826 1.70804 11.2569 1.97038 13.3632Z"
        fill="currentColor"
      />
      <path
        d="M18.6578 3.37812C17.3533 1.97616 15.4008 1.37528 13.5337 1.80123C13.1436 1.94002 12.8815 2.3073 12.8769 2.72132C13.0684 3.11484 13.5005 3.3305 13.9301 3.24693C15.2399 2.96096 16.6011 3.4147 17.4773 4.42933C18.3642 5.43418 18.6628 6.82877 18.2653 8.10868C18.1712 8.50233 18.4066 8.89956 18.7971 9.00609C19.1875 9.11263 19.5921 8.89001 19.711 8.50315C20.3353 6.73184 19.9301 4.76057 18.6578 3.37905"
        fill="currentColor"
      />
      <path
        d="M16.6874 5.21738C16.0276 4.57353 15.1013 4.28112 14.1914 4.42941C13.9494 4.46881 13.7483 4.63717 13.6669 4.8684C13.5855 5.09964 13.6369 5.35686 13.8009 5.53911C13.9648 5.72136 14.2152 5.79955 14.4537 5.74299C14.8917 5.60432 15.3692 5.7636 15.6361 6.13746C15.9072 6.4672 16.0049 6.90628 15.8994 7.31985C15.7952 7.64492 15.9719 7.99335 16.2957 8.10139C16.6195 8.20942 16.97 8.03686 17.0818 7.71432C17.477 6.88019 17.3205 5.88907 16.6874 5.21738Z"
        fill="currentColor"
      />
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M8.67115 10.4726C7.05488 10.1048 5.39112 10.8561 4.59829 12.3118C4.26943 12.9847 4.25522 13.7687 4.55947 14.4531C4.86372 15.1375 5.45525 15.6522 6.17516 15.859C7.87689 16.4117 9.7259 15.6274 10.5113 14.0198C10.8326 13.3097 10.8106 12.4916 10.4517 11.7998C10.0928 11.108 9.43665 10.6188 8.67115 10.4726ZM7.48874 14.1519C7.16848 14.6968 6.49497 14.9213 5.91186 14.6775C5.67253 14.5689 5.49184 14.3621 5.41624 14.1104C5.34065 13.8586 5.37753 13.5865 5.5174 13.364C5.82039 12.8763 6.41765 12.6591 6.96311 12.8383C7.23328 12.9087 7.45397 13.1032 7.55769 13.3624C7.66141 13.6216 7.63581 13.9146 7.48874 14.1519ZM8.01615 13.1006C8.22848 13.1286 8.43654 13.0248 8.54178 12.8383L8.53987 12.8373C8.67041 12.5762 8.54112 12.4451 8.41246 12.3145L8.41061 12.3127C8.21301 12.3453 8.02983 12.4367 7.88499 12.575C7.75383 12.8383 7.75383 12.9695 8.01615 13.1006Z"
        fill="currentColor"
      />
    </svg>
  );
}

/** Footer SNS — Instagram (SvgIcSocialInstagramMedium, verbatim outline path + brand gradient) */
export function SocialInstagramIcon({
  gradientId = "wev-ig-grad",
  ...props
}: IconProps & { gradientId?: string }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      {...props}
    >
      <defs>
        <radialGradient
          id={gradientId}
          cx="30%"
          cy="107%"
          r="150%"
          fx="30%"
          fy="107%"
        >
          <stop offset="0%" stopColor="#fdf497" />
          <stop offset="5%" stopColor="#fdf497" />
          <stop offset="45%" stopColor="#fd5949" />
          <stop offset="60%" stopColor="#d6249f" />
          <stop offset="90%" stopColor="#285AEB" />
        </radialGradient>
      </defs>
      <path
        d="M12.0057 3.47083C14.7861 3.47083 15.1153 3.48303 16.2088 3.53181C17.225 3.57652 17.7738 3.74725 18.1396 3.88952C18.6233 4.0765 18.9729 4.30413 19.3347 4.66591C19.7005 5.03175 19.9241 5.37726 20.1111 5.86098C20.2534 6.22682 20.4241 6.77965 20.4688 7.7918C20.5176 8.88932 20.5298 9.21858 20.5298 11.9949C20.5298 14.7753 20.5176 15.1045 20.4688 16.198C20.4241 17.2142 20.2534 17.763 20.1111 18.1288C19.9241 18.6125 19.6965 18.9621 19.3347 19.3239C18.9688 19.6897 18.6233 19.9133 18.1396 20.1003C17.7738 20.2425 17.221 20.4133 16.2088 20.458C15.1113 20.5068 14.782 20.5189 12.0057 20.5189C9.22533 20.5189 8.89607 20.5068 7.80262 20.458C6.7864 20.4133 6.23764 20.2425 5.8718 20.1003C5.38808 19.9133 5.0385 19.6856 4.67672 19.3239C4.31089 18.958 4.08732 18.6125 3.90033 18.1288C3.75806 17.763 3.58734 17.2101 3.54262 16.198C3.49384 15.1005 3.48165 14.7712 3.48165 11.9949C3.48165 9.21451 3.49384 8.88526 3.54262 7.7918C3.58734 6.77558 3.75806 6.22682 3.90033 5.86098C4.08732 5.37726 4.31495 5.02768 4.67672 4.66591C5.04256 4.30007 5.38808 4.0765 5.8718 3.88952C6.23764 3.74725 6.79046 3.57652 7.80262 3.53181C8.89607 3.48303 9.22533 3.47083 12.0057 3.47083ZM12.0057 1.59692C9.18061 1.59692 8.82697 1.60912 7.71726 1.6579C6.61161 1.70668 5.85148 1.88553 5.19296 2.14162C4.506 2.4099 3.92472 2.76354 3.34751 3.34482C2.76623 3.92204 2.41259 4.50331 2.1443 5.18621C1.88822 5.84879 1.70936 6.60486 1.66058 7.71051C1.6118 8.82428 1.59961 9.17793 1.59961 12.003C1.59961 14.8281 1.6118 15.1818 1.66058 16.2915C1.70936 17.3971 1.88822 18.1573 2.1443 18.8158C2.41259 19.5027 2.76623 20.084 3.34751 20.6612C3.92472 21.2384 4.506 21.5961 5.1889 21.8604C5.85148 22.1164 6.60754 22.2953 7.71319 22.3441C8.8229 22.3929 9.17655 22.4051 12.0016 22.4051C14.8267 22.4051 15.1804 22.3929 16.2901 22.3441C17.3957 22.2953 18.1559 22.1164 18.8144 21.8604C19.4973 21.5961 20.0786 21.2384 20.6558 20.6612C21.233 20.084 21.5907 19.5027 21.8549 18.8198C22.111 18.1573 22.2899 17.4012 22.3386 16.2955C22.3874 15.1858 22.3996 14.8322 22.3996 12.0071C22.3996 9.18199 22.3874 8.82835 22.3386 7.71864C22.2899 6.61299 22.111 5.85285 21.8549 5.19434C21.5988 4.50331 21.2452 3.92204 20.6639 3.34482C20.0867 2.76761 19.5054 2.4099 18.8225 2.14568C18.1599 1.8896 17.4039 1.71074 16.2982 1.66196C15.1844 1.60912 14.8308 1.59692 12.0057 1.59692Z"
        fill={`url(#${gradientId})`}
      />
      <path
        d="M12.0057 6.66602C9.05988 6.66602 6.66992 9.05598 6.66992 12.0018C6.66992 14.9477 9.05988 17.3376 12.0057 17.3376C14.9516 17.3376 17.3415 14.9477 17.3415 12.0018C17.3415 9.05598 14.9516 6.66602 12.0057 6.66602ZM12.0057 15.4637C10.0952 15.4637 8.54383 13.9124 8.54383 12.0018C8.54383 10.0913 10.0952 8.53992 12.0057 8.53992C13.9163 8.53992 15.4676 10.0913 15.4676 12.0018C15.4676 13.9124 13.9163 15.4637 12.0057 15.4637Z"
        fill={`url(#${gradientId})`}
      />
      <circle cx="17.55" cy="6.45" r="1.25" fill={`url(#${gradientId})`} />
    </svg>
  );
}

/** Search Magnifier Icon */
export function SearchIcon(props: IconProps) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      {...props}
    >
      <circle
        cx="11"
        cy="11"
        r="7"
        stroke="currentColor"
        strokeWidth="2"
      />
      <path
        d="M16.2 16.2L20.5 20.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Close X Icon */
export function CloseIcon(props: IconProps) {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      {...props}
    >
      <path
        d="M5.5 5.5L18.5 18.5M18.5 5.5L5.5 18.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Chevron Down Icon */
export function ChevronDownIcon(props: IconProps) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      {...props}
    >
      <path
        d="M6 9L12 15L18 9"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** DM Add Person Icon */
export function AddPersonIcon(props: IconProps) {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      {...props}
    >
      <circle cx="9.5" cy="7.5" r="3.5" stroke="currentColor" strokeWidth="1.8" />
      <path
        d="M3.5 19C3.5 15.9624 6.18629 13.5 9.5 13.5C12.8137 13.5 15.5 15.9624 15.5 19"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M19 10V16M16 13H22"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Verified Teal Check Badge (IllitOne DM artist verified badge) */
export function VerifiedBadgeIcon(props: IconProps) {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 16 16"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      {...props}
    >
      <circle cx="8" cy="8" r="7" fill="#00CBD5" />
      <path
        d="M5 8.1L7.1 10.2L11.2 5.9"
        stroke="white"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** 4-point Cyan Sparkle Icon for DM status pills */
export function SparkleIcon(props: IconProps) {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 16 16"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      {...props}
    >
      <path
        d="M8 1.5L9.75 6.25L14.5 8L9.75 9.75L8 14.5L6.25 9.75L1.5 8L6.25 6.25L8 1.5Z"
        fill="#00CBD5"
      />
    </svg>
  );
}

/** Compact IllitOne rounded-square 'I1' emblem (28x28, Community header) */
export function WeverseMarkSquareIcon(props: IconProps) {
  return (
    <svg
      width="28"
      height="28"
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      {...props}
    >
      <rect width="28" height="28" rx="9" fill="currentColor" />
      <path
        d="M9.5 8.5V19.5M14.8 11.2L17.8 8.5V19.5M15.4 19.5H20.2"
        stroke="white"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Notice Megaphone Icon */
export function MegaphoneIcon(props: IconProps) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      {...props}
    >
      <path
        d="M18.5 4.8L9.8 8.6H5.6C4.44 8.6 3.5 9.54 3.5 10.7V13.3C3.5 14.46 4.44 15.4 5.6 15.4H6.8L8.1 19.4C8.28 19.95 8.79 20.32 9.37 20.32H10.1C10.94 20.32 11.53 19.51 11.27 18.71L10.2 15.4H9.8L18.5 19.2C19.32 19.56 20.25 18.96 20.25 18.06V5.94C20.25 5.04 19.32 4.44 18.5 4.8Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M9.8 8.6V15.4"
        stroke="currentColor"
        strokeWidth="1.8"
      />
    </svg>
  );
}

/** Heart Like Icon */
export function HeartIcon({
  filled = false,
  ...props
}: IconProps & { filled?: boolean }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill={filled ? "currentColor" : "none"}
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      {...props}
    >
      <path
        d="M12 20.25C12 20.25 3.75 15.3 3.75 9.45C3.75 6.8 5.82 4.75 8.4 4.75C9.98 4.75 11.37 5.56 12 6.76C12.63 5.56 14.02 4.75 15.6 4.75C18.18 4.75 20.25 6.8 20.25 9.45C20.25 15.3 12 20.25 12 20.25Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Comment Speech Bubble Icon */
export function CommentIcon(props: IconProps) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      {...props}
    >
      <path
        d="M4.5 11.5C4.5 7.63 7.86 4.5 12 4.5C16.14 4.5 19.5 7.63 19.5 11.5C19.5 15.37 16.14 18.5 12 18.5C10.8 18.5 9.67 18.23 8.67 17.76L4.9 18.9L6.06 15.58C5.08 14.43 4.5 13.02 4.5 11.5Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Share Icon (Notice Detail) */
export function ShareIcon(props: IconProps) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      {...props}
    >
      <path
        d="M12 4V14.5M12 4L8 8M12 4L16 8"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M5 13.5V18C5 19.1 5.9 20 7 20H17C18.1 20 19 19.1 19 18V13.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Play Triangle Icon (Media / LIVE cards) */
export function PlayTriangleIcon(props: IconProps) {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      {...props}
    >
      <path d="M8.5 6.2L18.5 12L8.5 17.8V6.2Z" fill="currentColor" />
    </svg>
  );
}

/** Shopping Bag Icon */
export function ShoppingBagIcon(props: IconProps) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      {...props}
    >
      <path
        d="M6.5 8.5H17.5L18.6 19.2C18.67 19.9 18.12 20.5 17.42 20.5H6.58C5.88 20.5 5.33 19.9 5.4 19.2L6.5 8.5Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M9 8.5V6.8C9 5.25 10.34 4 12 4C13.66 4 15 5.25 15 6.8V8.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Up Arrow Icon (Policy Back-to-Top button) */
export function ArrowUpIcon(props: IconProps) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      {...props}
    >
      <path
        d="M12 19V5M12 5L6 11M12 5L18 11"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Check Circle Icon */
export function CheckCircleIcon(props: IconProps) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      {...props}
    >
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.9" />
      <path
        d="M8.5 12.2L10.8 14.5L15.6 9.6"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Notification Bell Icon (24x24, top-right header) */
export function BellIcon(props: IconProps) {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      {...props}
    >
      <path
        d="M18 8.5C18 5.18629 15.3137 2.5 12 2.5C8.68629 2.5 6 5.18629 6 8.5C6 14.3 3.5 16.5 3.5 16.5H20.5C20.5 16.5 18 14.3 18 8.5Z"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M13.8 19.5C13.45 20.11 12.78 20.5 12 20.5C11.22 20.5 10.55 20.11 10.2 19.5"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

