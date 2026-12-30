/**
 * Pictures of a phone's screen: side by side where there is room, one under the other on a phone.
 * At the page's width, one alone would be taller than the window. Put only pictures in it, each in a
 * paragraph of its own. See "Pictures of building plans" in CONTRIBUTING.md.
 *
 * @param {{ children: import("react").ReactNode }} props
 */
export function PhoneScreens({ children }) {
  return (
    <div className="my-6 flex flex-wrap justify-center gap-4 *:m-0 *:min-w-0 *:max-w-[300px] *:flex-[1_1_240px] [&_img]:m-0 [&_img]:h-auto [&_img]:w-full [&_img]:rounded-xl [&_img]:border">
      {children}
    </div>
  )
}
