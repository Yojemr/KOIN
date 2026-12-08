import { useEffect, useState } from 'react';
const SVG_ICONS = {
  feedback: {
    outline: 'M480-360q17 0 28.5-11.5T520-400q0-17-11.5-28.5T480-440q-17 0-28.5 11.5T440-400q0 17 11.5 28.5T480-360Zm28.5-171.5Q520-543 520-560v-160q0-17-11.5-28.5T480-760q-17 0-28.5 11.5T440-720v160q0 17 11.5 28.5T480-520q17 0 28.5-11.5ZM240-240l-92 92q-19 19-43.5 8.5T80-177v-623q0-33 23.5-56.5T160-880h640q33 0 56.5 23.5T880-800v480q0 33-23.5 56.5T800-240H240Zm-34-80h594v-480H160v525l46-45Zm-46 0v-480 480Z',
    filled: 'm240-240-92 92q-19 19-43.5 8.5T80-177v-623q0-33 23.5-56.5T160-880h640q33 0 56.5 23.5T880-800v480q0 33-23.5 56.5T800-240H240Zm240-120q17 0 28.5-11.5T520-400q0-17-11.5-28.5T480-440q-17 0-28.5 11.5T440-400q0 17 11.5 28.5T480-360Zm28.5-171.5Q520-543 520-560v-160q0-17-11.5-28.5T480-760q-17 0-28.5 11.5T440-720v160q0 17 11.5 28.5T480-520q17 0 28.5-11.5Z',
  },
  thumb_up: {
    outline: 'M840-640q32 0 56 24t24 56v80q0 7-2 15t-4 15L794-168q-9 20-30 34t-44 14H280v-520l240-238q15-15 35.5-17.5T595-888q19 10 28 28t4 37l-45 183h258Zm-480 34v406h360l120-280v-80H480l54-220-174 174ZM160-120q-33 0-56.5-23.5T80-200v-360q0-33 23.5-56.5T160-640h120v80H160v360h120v80H160Zm200-80v-406 406Z',
    filled: 'M840-640q32 0 56 24t24 56v80q0 7-1.5 15t-4.5 15L794-168q-9 20-30 34t-44 14H400q-33 0-56.5-23.5T320-200v-407q0-16 6.5-30.5T344-663l217-216q15-14 35.5-17t39.5 7q19 10 27.5 28t3.5 37l-45 184h218ZM160-120q-33 0-56.5-23.5T80-200v-360q0-33 23.5-56.5T160-640q33 0 56.5 23.5T240-560v360q0 33-23.5 56.5T160-120Z',
  },
  chat_bubble: {
    outline: 'm240-240-92 92q-19 19-43.5 8.5T80-177v-623q0-33 23.5-56.5T160-880h640q33 0 56.5 23.5T880-800v480q0 33-23.5 56.5T800-240H240Zm-34-80h594v-480H160v525l46-45Zm-46 0v-480 480Z',
    filled: 'm240-240-92 92q-19 19-43.5 8.5T80-177v-623q0-33 23.5-56.5T160-880h640q33 0 56.5 23.5T880-800v480q0 33-23.5 56.5T800-240H240Z',
  },
  check_small: {
    outline: 'm400-416 236-236q11-11 28-11t28 11q11 11 11 28t-11 28L428-332q-12 12-28 12t-28-12L268-436q-11-11-11-28t11-28q11-11 28-11t28 11l76 76Z',
    filled: 'm400-416 236-236q11-11 28-11t28 11q11 11 11 28t-11 28L428-332q-12 12-28 12t-28-12L268-436q-11-11-11-28t11-28q11-11 28-11t28 11l76 76Z',
  },
  expand_more: {
    outline: 'M465-364.5q-7-2.5-13-8.5L268-557q-11-11-11-28t11-28q11-11 28-11t28 11l156 156 156-156q11-11 28-11t28 11q11 11 11 28t-11 28L508-373q-6 6-13 8.5t-15 2.5q-8 0-15-2.5Z',
    filled: 'M465-364.5q-7-2.5-13-8.5L268-557q-11-11-11-28t11-28q11-11 28-11t28 11l156 156 156-156q11-11 28-11t28 11q11 11 11 28t-11 28L508-373q-6 6-13 8.5t-15 2.5q-8 0-15-2.5Z',
  },
  forum: {
    outline: 'M840-136q-8 0-15-3t-13-9l-92-92H320q-33 0-56.5-23.5T240-320v-40h440q33 0 56.5-23.5T760-440v-280h40q33 0 56.5 23.5T880-640v463q0 18-12 29.5T840-136ZM160-473l47-47h393v-280H160v327Zm-40 137q-16 0-28-11.5T80-377v-423q0-33 23.5-56.5T160-880h440q33 0 56.5 23.5T680-800v280q0 33-23.5 56.5T600-440H240l-92 92q-6 6-13 9t-15 3Zm40-184v-280 280Z',
    filled: 'M840-136q-8 0-15-3t-13-9l-92-92H320q-33 0-56.5-23.5T240-320v-40h440q33 0 56.5-23.5T760-440v-280h40q33 0 56.5 23.5T880-640v463q0 18-12 29.5T840-136ZM120-336q-16 0-28-11.5T80-377v-423q0-33 23.5-56.5T160-880h440q33 0 56.5 23.5T680-800v280q0 33-23.5 56.5T600-440H240l-92 92q-6 6-13 9t-15 3Z',
  },
  bug_report: {
    outline: 'M480-120q-65 0-120.5-32T272-240h-72q-17 0-28.5-11.5T160-280q0-17 11.5-28.5T200-320h44q-3-20-3.5-40t-.5-40h-40q-17 0-28.5-11.5T160-440q0-17 11.5-28.5T200-480h40q0-20 .5-40t3.5-40h-44q-17 0-28.5-11.5T160-600q0-17 11.5-28.5T200-640h72q14-23 31.5-43t40.5-35l-37-38q-11-11-11-27.5t12-28.5q11-11 28-11t28 11l58 58q28-9 57-9t57 9l60-59q11-11 27.5-11t28.5 12q11 11 11 28t-11 28l-38 38q23 15 41.5 34.5T688-640h72q17 0 28.5 11.5T800-600q0 17-11.5 28.5T760-560h-44q3 20 3.5 40t.5 40h40q17 0 28.5 11.5T800-440q0 17-11.5 28.5T760-400h-40q0 20-.5 40t-3.5 40h44q17 0 28.5 11.5T800-280q0 17-11.5 28.5T760-240h-72q-32 56-87.5 88T480-120Zm0-80q66 0 113-47t47-113v-160q0-66-47-113t-113-47q-66 0-113 47t-47 113v160q0 66 47 113t113 47Zm-40-120h80q17 0 28.5-11.5T560-360q0-17-11.5-28.5T520-400h-80q-17 0-28.5 11.5T400-360q0 17 11.5 28.5T440-320Zm0-160h80q17 0 28.5-11.5T560-520q0-17-11.5-28.5T520-560h-80q-17 0-28.5 11.5T400-520q0 17 11.5 28.5T440-480Zm40 40Z',
    filled: 'M480-120q-65 0-120.5-32T272-240h-72q-17 0-28.5-11.5T160-280q0-17 11.5-28.5T200-320h44q-3-20-3.5-40t-.5-40h-40q-17 0-28.5-11.5T160-440q0-17 11.5-28.5T200-480h40q0-20 .5-40t3.5-40h-44q-17 0-28.5-11.5T160-600q0-17 11.5-28.5T200-640h72q14-23 31.5-43t40.5-35l-37-38q-11-11-11-27.5t12-28.5q11-11 28-11t28 11l58 58q28-9 57-9t57 9l60-59q11-11 27.5-11t28.5 12q11 11 11 28t-11 28l-38 38q23 15 41.5 34.5T688-640h72q17 0 28.5 11.5T800-600q0 17-11.5 28.5T760-560h-44q3 20 3.5 40t.5 40h40q17 0 28.5 11.5T800-440q0 17-11.5 28.5T760-400h-40q0 20-.5 40t-3.5 40h44q17 0 28.5 11.5T800-280q0 17-11.5 28.5T760-240h-72q-32 56-87.5 88T480-120Zm-40-200h80q17 0 28.5-11.5T560-360q0-17-11.5-28.5T520-400h-80q-17 0-28.5 11.5T400-360q0 17 11.5 28.5T440-320Zm0-160h80q17 0 28.5-11.5T560-520q0-17-11.5-28.5T520-560h-80q-17 0-28.5 11.5T400-520q0 17 11.5 28.5T440-480Z',
  },
  new_releases: {
    outline: 'm438-452-58-57q-11-11-27.5-11T324-508q-11 11-11 28t11 28l86 86q12 12 28 12t28-12l170-170q12-12 11.5-28T636-592q-12-12-28.5-12.5T579-593L438-452ZM326-90l-58-98-110-24q-15-3-24-15.5t-7-27.5l11-113-75-86q-10-11-10-26t10-26l75-86-11-113q-2-15 7-27.5t24-15.5l110-24 58-98q8-13 22-17.5t28 1.5l104 44 104-44q14-6 28-1.5t22 17.5l58 98 110 24q15 3 24 15.5t7 27.5l-11 113 75 86q10 11 10 26t-10 26l-75 86 11 113q2 15-7 27.5T802-212l-110 24-58 98q-8 13-22 17.5T584-74l-104-44-104 44q-14 6-28 1.5T326-90Zm52-72 102-44 104 44 56-96 110-26-10-112 74-84-74-86 10-112-110-24-58-96-102 44-104-44-56 96-110 24 10 112-74 86 74 84-10 114 110 24 58 96Zm102-318Z',
    filled: 'm438-452-58-57q-11-11-27.5-11T324-508q-11 11-11 28t11 28l86 86q12 12 28 12t28-12l170-170q12-12 11.5-28T636-592q-12-12-28.5-12.5T579-593L438-452ZM326-90l-58-98-110-24q-15-3-24-15.5t-7-27.5l11-113-75-86q-10-11-10-26t10-26l75-86-11-113q-2-15 7-27.5t24-15.5l110-24 58-98q8-13 22-17.5t28 1.5l104 44 104-44q14-6 28-1.5t22 17.5l58 98 110 24q15 3 24 15.5t7 27.5l-11 113 75 86q10 11 10 26t-10 26l-75 86 11 113q2 15-7 27.5T802-212l-110 24-58 98q-8 13-22 17.5T584-74l-104-44-104 44q-14 6-28 1.5T326-90Z',
  },
  heart_broken: {
    outline: 'M160-620q0 30 10.5 57t37.5 61.5q27 34.5 73 82.5t117 120q4 4 8.5 2.5t5.5-6.5l19-177q-52 0-83-40.5T331-610l38-133q-16-8-33.5-12.5T300-760q-58 0-99 41t-41 99Zm640 0q0-58-41-99t-99-41q-11 0-22 1.5t-22 5.5l-24 73q45 12 66.5 53.5T666-540l-52 175q-2 5 3.5 8.5T628-358q55-56 89-93.5t52.5-66Q788-546 794-569t6-51Zm-134 80Zm-335-70Zm122.5 459q-13.5-5-24.5-15-109-96-177-161.5t-106.5-115Q107-492 93.5-533T80-620q0-92 64-156t156-64q66 0 116 25.5t36 73.5l-37 130q-5 20 6.5 35.5T453-560h67l-26 254q-1 8 6.5 9t9.5-6l74-245q6-20-6-36t-32-16h-66l61-181q11-35 46-47t73-12q92 0 156 64t64 156q0 44-16 87t-55.5 95q-39.5 52-106 117.5T534-166q-11 10-25 15t-28 5q-14 0-27.5-5Z',
    filled: 'M453.5-151q-13.5-5-24.5-15-109-96-177-161.5t-106.5-115Q107-492 93.5-533T80-620q0-92 64-156t156-64q66 0 116 25.5t36 73.5l-37 130q-5 20 6.5 35.5T453-560h67l-26 254q-1 8 6.5 9t9.5-6l74-245q6-20-6-36t-32-16h-66l61-181q11-35 46-47t73-12q92 0 156 64t64 156q0 44-16 87t-55.5 95q-39.5 52-106 117.5T534-166q-11 10-25 15t-28 5q-14 0-27.5-5Z',
  },
  star: {
    outline: 'm354-287 126-76 126 77-33-144 111-96-146-13-58-136-58 135-146 13 111 97-33 143Zm126 18L314-169q-11 7-23 6t-21-8q-9-7-14-17.5t-2-23.5l44-189-147-127q-10-9-12.5-20.5T140-571q4-11 12-18t22-9l194-17 75-178q5-12 15.5-18t21.5-6q11 0 21.5 6t15.5 18l75 178 194 17q14 2 22 9t12 18q4 11 1.5 22.5T809-528L662-401l44 189q3 13-2 23.5T690-171q-9 7-21 8t-23-6L480-269Zm0-201Z',
    filled: 'M480-269 314-169q-11 7-23 6t-21-8q-9-7-14-17.5t-2-23.5l44-189-147-127q-10-9-12.5-20.5T140-571q4-11 12-18t22-9l194-17 75-178q5-12 15.5-18t21.5-6q11 0 21.5 6t15.5 18l75 178 194 17q14 2 22 9t12 18q4 11 1.5 22.5T809-528L662-401l44 189q3 13-2 23.5T690-171q-9 7-21 8t-23-6L480-269Z',
  },
  light_mode: {
    outline: 'M565-395q35-35 35-85t-35-85q-35-35-85-35t-85 35q-35 35-35 85t35 85q35 35 85 35t85-35Zm-226.5 56.5Q280-397 280-480t58.5-141.5Q397-680 480-680t141.5 58.5Q680-563 680-480t-58.5 141.5Q563-280 480-280t-141.5-58.5ZM80-440q-17 0-28.5-11.5T40-480q0-17 11.5-28.5T80-520h80q17 0 28.5 11.5T200-480q0 17-11.5 28.5T160-440H80Zm720 0q-17 0-28.5-11.5T760-480q0-17 11.5-28.5T800-520h80q17 0 28.5 11.5T920-480q0 17-11.5 28.5T880-440h-80ZM451.5-771.5Q440-783 440-800v-80q0-17 11.5-28.5T480-920q17 0 28.5 11.5T520-880v80q0 17-11.5 28.5T480-760q-17 0-28.5-11.5Zm0 720Q440-63 440-80v-80q0-17 11.5-28.5T480-200q17 0 28.5 11.5T520-160v80q0 17-11.5 28.5T480-40q-17 0-28.5-11.5ZM226-678l-43-42q-12-11-11.5-28t11.5-29q12-12 29-12t28 12l42 43q11 12 11 28t-11 28q-11 12-27.5 11.5T226-678Zm494 495-42-43q-11-12-11-28.5t11-27.5q11-12 27.5-11.5T734-282l43 42q12 11 11.5 28T777-183q-12 12-29 12t-28-12Zm-42-495q-12-11-11.5-27.5T678-734l42-43q11-12 28-11.5t29 11.5q12 12 12 29t-12 28l-43 42q-12 11-28 11t-28-11ZM183-183q-12-12-12-29t12-28l43-42q12-11 28.5-11t27.5 11q12 11 11.5 27.5T282-226l-42 43q-11 12-28 11.5T183-183Zm297-297Z',
    filled: 'M338.5-338.5Q280-397 280-480t58.5-141.5Q397-680 480-680t141.5 58.5Q680-563 680-480t-58.5 141.5Q563-280 480-280t-141.5-58.5ZM80-440q-17 0-28.5-11.5T40-480q0-17 11.5-28.5T80-520h80q17 0 28.5 11.5T200-480q0 17-11.5 28.5T160-440H80Zm720 0q-17 0-28.5-11.5T760-480q0-17 11.5-28.5T800-520h80q17 0 28.5 11.5T920-480q0 17-11.5 28.5T880-440h-80ZM451.5-771.5Q440-783 440-800v-80q0-17 11.5-28.5T480-920q17 0 28.5 11.5T520-880v80q0 17-11.5 28.5T480-760q-17 0-28.5-11.5Zm0 720Q440-63 440-80v-80q0-17 11.5-28.5T480-200q17 0 28.5 11.5T520-160v80q0 17-11.5 28.5T480-40q-17 0-28.5-11.5ZM226-678l-43-42q-12-11-11.5-28t11.5-29q12-12 29-12t28 12l42 43q11 12 11 28t-11 28q-11 12-27.5 11.5T226-678Zm494 495-42-43q-11-12-11-28.5t11-27.5q11-12 27.5-11.5T734-282l43 42q12 11 11.5 28T777-183q-12 12-29 12t-28-12Zm-42-495q-12-11-11.5-27.5T678-734l42-43q11-12 28-11.5t29 11.5q12 12 12 29t-12 28l-43 42q-12 11-28 11t-28-11ZM183-183q-12-12-12-29t12-28l43-42q12-11 28.5-11t27.5 11q12 11 11.5 27.5T282-226l-42 43q-11 12-28 11.5T183-183Z',
  },
  stars_2: {
    outline: 'm354-287 126-76 126 77-33-144 111-96-146-13-58-136-58 135-146 13 111 97-33 143Zm126 18L314-169q-11 7-23 6t-21-8q-9-7-14-17.5t-2-23.5l44-189-147-127q-10-9-12.5-20.5T140-571q4-11 12-18t22-9l194-17 75-178q5-12 15.5-18t21.5-6q11 0 21.5 6t15.5 18l75 178 194 17q14 2 22 9t12 18q4 11 1.5 22.5T809-528L662-401l44 189q3 13-2 23.5T690-171q-9 7-21 8t-23-6L480-269Zm290-458-60 35q-6 3-11.5-.5T695-703l16-66-53-44q-5-5-3-10.5t9-6.5l70-6 27-63q2-6 9-6t9 6l27 63 70 6q7 1 9 6.5t-3 10.5l-53 44 16 66q2 7-3.5 10.5t-11.5.5l-60-35ZM480-481Z',
    filled: 'M480-269 314-169q-11 7-23 6t-21-8q-9-7-14-17.5t-2-23.5l44-189-147-127q-10-9-12.5-20.5T140-571q4-11 12-18t22-9l194-17 75-178q5-12 15.5-18t21.5-6q11 0 21.5 6t15.5 18l75 178 194 17q14 2 22 9t12 18q4 11 1.5 22.5T809-528L662-401l44 189q3 13-2 23.5T690-171q-9 7-21 8t-23-6L480-269Zm290-458-60 35q-6 3-11.5-.5T695-703l16-66-53-44q-5-5-3-10.5t9-6.5l70-6 27-63q2-6 9-6t9 6l27 63 70 6q7 1 9 6.5t-3 10.5l-53 44 16 66q2 7-3.5 10.5t-11.5.5l-60-35Z',
  },
};
export function MsIcon({ name, size = 18, filled = false, className = '' }) {
  const pieClass = name === 'pie_chart' ? 'ms-icon--pie' : '';
  const svgIcon = SVG_ICONS[name];
  const dimension = typeof size === 'number' ? `${size}px` : size;
  if (svgIcon) {
    return (
      <span
        className={`ms-icon ms-icon--svg ${filled ? 'is-filled' : ''} ${className}`.trim()}
        style={{ fontSize: dimension, width: dimension, height: dimension }}
        aria-hidden="true"
      >
        <svg
          viewBox="0 -960 960 960"
          width={dimension}
          height={dimension}
          fill="currentColor"
          focusable="false"
          aria-hidden="true"
        >
          <path d={filled ? svgIcon.filled : svgIcon.outline} />
        </svg>
      </span>
    );
  }
  return (
    <span
      className={`ms-icon ${pieClass} ${filled ? 'is-filled' : ''} ${className}`.trim()}
      style={{
        fontSize: typeof size === 'number' ? `${size}px` : size,
        width: typeof size === 'number' ? `${size}px` : size,
        height: typeof size === 'number' ? `${size}px` : size,
      }}
      aria-hidden="true"
    >
      {name}
    </span>
  );
}
export function BrandMark({ className = '' }) {
  return (
    <span className={`brand-mark ${className}`} aria-hidden="true">
      <svg viewBox="0 0 32 32" width="18" height="18" fill="none">
        <path
          d="M8.5 6.5h4.2v8.1l7.1-8.1h5.6L17.2 15.8l8.6 9.7h-5.8l-7.3-8.4v8.4H8.5V6.5z"
          fill="currentColor"
        />
        <circle cx="24.2" cy="7.2" r="1.9" fill="currentColor" />
      </svg>
    </span>
  );
}
export function IconDashboard({ size = 20, filled = false }) {
  return <MsIcon name="home" size={size} filled={filled} />;
}
export function IconTransactions({ size = 20, filled = false }) {
  return <MsIcon name="table_rows" size={size} filled={filled} />;
}
export function IconBudgets({ size = 20, filled = false }) {
  return <MsIcon name="pie_chart" size={size} filled={filled} />;
}
export function IconCategories({ size = 20, filled = false }) {
  return <MsIcon name="category" size={size} filled={filled} />;
}
export function IconExpandAll({ size = 18, className = '' }) {
  return <MsIcon name="expand_all" size={size} className={className} />;
}
export function IconSettings({ size = 18 }) {
  return <MsIcon name="settings" size={size} />;
}
export function IconLanding({ size = 18 }) {
  return <MsIcon name="home" size={size} />;
}
export function IconLogout({ size = 18 }) {
  return <MsIcon name="logout" size={size} />;
}
export function IconSun({ size = 18 }) {
  return <MsIcon name="sunny" size={size} />;
}
export function IconMoon({ size = 18 }) {
  return <MsIcon name="dark_mode" size={size} />;
}
export function IconPlus({ size = 20 }) {
  return <MsIcon name="add" size={size} />;
}
export function IconArrowUpRight({ size = 16 }) {
  return <MsIcon name="arrow_outward" size={size} />;
}
export function IconArrowDownLeft({ size = 16 }) {
  return <MsIcon name="south_west" size={size} />;
}
export function IconSearch({ size = 18 }) {
  return <MsIcon name="search" size={size} />;
}
export function IconFilter({ size = 18 }) {
  return <MsIcon name="filter_list" size={size} />;
}
export function IconSliders({ size = 18 }) {
  return <MsIcon name="page_info" size={size} />;
}
export function IconFeedback({ size = 18, filled = false }) {
  return <MsIcon name="feedback" size={size} filled={filled} />;
}
export function IconArrowBack({ size = 18 }) {
  return <MsIcon name="arrow_back" size={size} />;
}
export function IconThumbUp({ size = 18, filled = false }) {
  return <MsIcon name="thumb_up" size={size} filled={filled} />;
}
export function IconChat({ size = 18, filled = false }) {
  return <MsIcon name="chat_bubble" size={size} filled={filled} />;
}
export function IconCheck({ size = 16, className = '' }) {
  return <MsIcon name="check_small" size={size} className={className} />;
}
export function IconExpandMore({ size = 18 }) {
  return <MsIcon name="expand_more" size={size} />;
}
export function IconDownload({ size = 18 }) {
  return <MsIcon name="download" size={size} />;
}
export function IconCalendar({ size = 15 }) {
  return <MsIcon name="calendar_today" size={size} />;
}
export function IconMoney({ size = 15 }) {
  return <MsIcon name="payments" size={size} />;
}
export function IconText({ size = 15 }) {
  return <MsIcon name="notes" size={size} />;
}
export function IconUser({ size = 18 }) {
  return <MsIcon name="person" size={size} />;
}
export function IconGrid({ size = 20 }) {
  return <MsIcon name="apps" size={size} />;
}
export function IconRefresh({ size = 18 }) {
  return <MsIcon name="restart_alt" size={size} />;
}
export function IconPalette({ size = 18, filled = false }) {
  return <MsIcon name="palette" size={size} filled={filled} />;
}
export function IconStar({ size = 16 }) {
  return <MsIcon name="star" size={size} />;
}
export function IconHeart({ size = 14 }) {
  return <MsIcon name="favorite" size={size} filled />;
}
export function IconEdit({ size = 16 }) {
  return <MsIcon name="edit" size={size} />;
}
export function IconTrash({ size = 16 }) {
  return <MsIcon name="delete" size={size} />;
}
export function IconClose({ size = 18 }) {
  return <MsIcon name="close" size={size} />;
}
export function IconEye({ size = 18, open = false }) {
  return <MsIcon name={open ? 'visibility' : 'visibility_off'} size={size} />;
}
export function IconSpark({ size = 18 }) {
  return <MsIcon name="auto_awesome" size={size} />;
}
export function IconSparkles({ size = 18 }) {
  return <MsIcon name="auto_awesome" size={size} />;
}
export function IconWand({ size = 20 }) {
  return <MsIcon name="wand_stars" size={size} filled />;
}
export function IconWallet({ size = 18 }) {
  return <MsIcon name="account_balance_wallet" size={size} />;
}
export function IconShield({ size = 18 }) {
  return <MsIcon name="shield" size={size} />;
}
export function IconChevronLeft({ size = 18 }) {
  return <MsIcon name="chevron_left" size={size} />;
}
export function IconChevronRight({ size = 18 }) {
  return <MsIcon name="chevron_right" size={size} />;
}
export function IconMoreVertical({ size = 20 }) {
  return <MsIcon name="more_vert" size={size} />;
}
const UNKNOWN_CATEGORY_EMOJI = '❓';
const CATEGORY_EMOJI_RULES = [
  { emoji: '🏠', terms: ['hogar', 'casa', 'vivienda', 'arriendo', 'alquiler', 'renta', 'mueble', 'decoracion', 'limpieza', 'mantenimiento hogar', 'home', 'housing', 'rent', 'furniture'] },
  { emoji: '☕️', terms: ['cafe', 'cafeteria', 'coffee', 'espresso', 'expreso', 'capuccino', 'cappuccino', 'americano', 'latte', 'te', 'infusion', 'bebida caliente', 'chocolate caliente'] },
  { emoji: '🥤', terms: ['bebida', 'bebidas', 'jugo', 'zumo', 'refresco', 'gaseosa', 'soda', 'batido', 'licuado', 'drink', 'beverage', 'juice', 'soft drink'] },
  { emoji: '🍽️', terms: ['comida', 'aliment', 'mercado', 'supermercado', 'restaurante', 'cafe', 'desayuno', 'almuerzo', 'cena', 'fruta', 'verdura', 'domicilio', 'panaderia', 'helado', 'comestible', 'food', 'groceries', 'restaurant', 'meal'] },
  { emoji: '🚗', terms: ['transporte', 'movilidad', 'gasolina', 'combustible', 'parqueadero', 'peaje', 'taxi', 'uber', 'bus', 'metro', 'carro', 'auto', 'vehiculo', 'mecanico', 'taller', 'transport', 'fuel', 'commute', 'car'] },
  { emoji: '✈️', terms: ['viaje', 'hotel', 'vuelo', 'avion', 'hostal', 'turismo', 'maleta', 'excursion', 'vacacion', 'travel', 'flight', 'airfare', 'trip'] },
  { emoji: '🩺', terms: ['salud', 'medic', 'farmacia', 'consulta', 'odont', 'terapia', 'clinica', 'hospital', 'seguro medico', 'health', 'doctor', 'medicine', 'dental'] },
  { emoji: '🏋️‍♀️', terms: ['gym', 'gimnasio', 'deporte', 'ejercicio', 'entrenamiento', 'fitness', 'yoga', 'workout', 'exercise'] },
  { emoji: '📚', terms: ['educa', 'estudio', 'curso', 'libro', 'universidad', 'colegio', 'escuela', 'matricula', 'clase', 'education', 'school', 'tuition', 'books'] },
  { emoji: '🐾', terms: ['mascota', 'perro', 'gato', 'veterinaria', 'veterinario', 'croqueta', 'pet', 'puppy', 'kitten', 'vet'] },
  { emoji: '💳', terms: ['suscripcion', 'membresia', 'plan mensual', 'netflix', 'spotify', 'streaming', 'subscription', 'membership'] },
  { emoji: '🎬', terms: ['ocio', 'entretenimiento', 'cine', 'juego', 'musica', 'concierto', 'teatro', 'entertainment', 'movie', 'concert', 'games'] },
  { emoji: '⚡', terms: ['servicio', 'luz', 'agua', 'internet', 'energia', 'telefono', 'celular', 'gas', 'telefonia', 'utilities', 'electricity', 'water', 'phone', 'bills'] },
  { emoji: '💼', terms: ['salario', 'trabajo', 'ingreso', 'nomina', 'sueldo', 'freelance', 'empleo', 'oficina', 'salary', 'income', 'work', 'business'] },
  { emoji: '👛', terms: ['billetera', 'monedero', 'cartera', 'wallet', 'purse', 'coin purse'] },
  { emoji: '💰', terms: ['ahorro', 'inversion', 'banco', 'efectivo', 'dinero', 'interes', 'prestamo', 'impuesto', 'finanza', 'savings', 'investment', 'bank', 'money', 'tax'] },
  { emoji: '🎁', terms: ['donacion', 'caridad', 'regalo', 'beneficencia', 'gift', 'donation', 'charity'] },
  { emoji: '🛍️', terms: ['compra', 'ropa', 'tienda', 'zapato', 'accesorio', 'shopping', 'clothing', 'apparel'] },
  { emoji: '💄', terms: ['belleza', 'estetica', 'cosmetica', 'maquillaje', 'peluqueria', 'barberia', 'spa', 'cuidado personal', 'beauty', 'makeup', 'haircut'] },
  { emoji: '👶', terms: ['hijo', 'hija', 'bebe', 'nino', 'nina', 'guarderia', 'familia', 'pension alimenticia', 'baby', 'child', 'family', 'kids'] },
  { emoji: '🛡️', terms: ['seguro', 'poliza', 'aseguradora', 'insurance'] },
];
function normalizeCategoryName(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('es')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}
function getCategoryEmoji(name) {
  const normalized = normalizeCategoryName(name);
  if (!normalized) return UNKNOWN_CATEGORY_EMOJI;
  let bestMatch = null;
  let bestScore = 0;
  for (const rule of CATEGORY_EMOJI_RULES) {
    for (const rawTerm of rule.terms) {
      const term = normalizeCategoryName(rawTerm);
      const matched = term.length < 5
        ? normalized.split(' ').some((token) => token === term || token === term + 's' || token === term + 'es')
        : normalized.includes(term);
      if (!matched) continue;
      const score = term.length + term.split(' ').length * 4;
      if (score > bestScore) {
        bestMatch = rule.emoji;
        bestScore = score;
      }
    }
  }
  return bestMatch ?? UNKNOWN_CATEGORY_EMOJI;
}
export function categoryEmoji(name = '') {
  return getCategoryEmoji(name);
}
let emojiIndexPromise;
const resolvedEmojiCache = new Map();
const IGNORED_CATEGORY_WORDS = new Set([
  'categoria', 'categorias', 'gasto', 'gastos', 'ingreso', 'ingresos', 'pago', 'pagos',
  'compra', 'compras', 'mensual', 'mensuales', 'personal', 'otros', 'otro', 'varios',
  'para', 'con', 'por', 'del', 'las', 'los', 'una', 'uno', 'the', 'and', 'for',
]);
function normalizeEmojiSearch(value) {
  return normalizeCategoryName(value).split(' ').filter((token) =>
    token.length > 2 && !IGNORED_CATEGORY_WORDS.has(token),
  );
}
async function loadEmojiIndex() {
  emojiIndexPromise ??= import('./data/emoji-annotations-es.json').then((module) => module.default);
  return emojiIndexPromise;
}
function resolveEmojiFromIndex(name, entries) {
  const input = normalizeEmojiSearch(name);
  if (!input.length) return null;
  const ranked = [];
  for (const [emoji, shortName, annotations] of entries) {
    let score = 0;
    let matched = 0;
    const titleTokens = normalizeEmojiSearch(shortName);
    for (const rawTerm of annotations) {
      const term = normalizeCategoryName(rawTerm);
      if (!term) continue;
      if (input.some((token) => token === term)) {
        score = Math.max(score, 12 + term.length);
        matched += 1;
        continue;
      }
      const termTokens = term.split(' ').filter((token) => token.length > 2);
      const overlap = input.filter((token) => termTokens.some((termToken) =>
        termToken === token || (token.length >= 5 && termToken.startsWith(token)) ||
        (termToken.length >= 5 && token.startsWith(termToken)),
      )).length;
      if (overlap) {
        const phrase = input.length > 1 && input.every((token) => term.includes(token));
        score = Math.max(score, (phrase ? 10 : 4) + overlap * 3 + Math.min(term.length, 12) / 10);
        matched += overlap;
      }
    }
    if (matched) {
      const titleOverlap = input.filter((token) => titleTokens.includes(token)).length;
      const titleStartsWithInput = input.some((token) => normalizeCategoryName(shortName).startsWith(token));
      ranked.push({
        emoji,
        score,
        titleScore: titleOverlap * 3 + (titleStartsWithInput ? 2 : 0),
        titleLength: normalizeCategoryName(shortName).length,
      });
    }
  }
  ranked.sort((left, right) => right.score - left.score || right.titleScore - left.titleScore || left.titleLength - right.titleLength);
  if (!ranked.length || ranked[0].score < 7) return null;
  return ranked[0].emoji;
}
export function CategoryEmoji({ name = '', className = '' }) {
  const normalizedName = normalizeCategoryName(name);
  const curatedEmoji = getCategoryEmoji(name);
  const [emoji, setEmoji] = useState(curatedEmoji);
  useEffect(() => {
    let active = true;
    setEmoji(curatedEmoji);
    if (curatedEmoji !== UNKNOWN_CATEGORY_EMOJI || !normalizedName) return () => { active = false; };
    const cached = resolvedEmojiCache.get(normalizedName);
    if (cached) {
      setEmoji(cached);
      return () => { active = false; };
    }
    loadEmojiIndex().then((entries) => {
      const match = resolveEmojiFromIndex(name, entries) ?? UNKNOWN_CATEGORY_EMOJI;
      resolvedEmojiCache.set(normalizedName, match);
      if (active) setEmoji(match);
    }).catch(() => {
    });
    return () => { active = false; };
  }, [curatedEmoji, name, normalizedName]);
  return <span className={`category-emoji ${className}`.trim()} aria-hidden="true">{emoji}</span>;
}
