import * as React from "react"
import { Button } from "@/components/ui/button"
import { DayPicker, getDefaultClassNames, type DayButton } from "react-day-picker"
import { cn } from "cn"
import "react-day-picker/style.css"

function Calendar({
  className,
  classNames,
  components,
  showOutsideDays = true,
  ...props
}: React.ComponentProps<typeof DayPicker>) {
  const defaultClassNames = getDefaultClassNames()

  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      className={cn(
        "group/calendar w-fit bg-background p-3 [--rdp-accent-color:var(--primary)] [--rdp-accent-background-color:color-mix(in_oklch,var(--primary),transparent_90%)] [--rdp-day-height:2.25rem] [--rdp-day-width:2.25rem] [--rdp-day_button-height:2.25rem] [--rdp-day_button-width:2.25rem]",
        className
      )}
      classNames={{
        root: cn("w-fit", defaultClassNames.root),
        months: cn("relative flex flex-col gap-4", defaultClassNames.months),
        month: cn("flex flex-col gap-4", defaultClassNames.month),
        nav: cn(
          "absolute inset-x-0 top-0 flex w-full items-center justify-between",
          defaultClassNames.nav
        ),
        button_previous: cn(
          "size-8 rounded-lg hover:bg-primary/10",
          defaultClassNames.button_previous
        ),
        button_next: cn(
          "size-8 rounded-lg hover:bg-primary/10",
          defaultClassNames.button_next
        ),
        month_caption: cn(
          "flex h-9 items-center justify-center font-medium",
          defaultClassNames.month_caption
        ),
        month_grid: cn("w-full border-collapse", defaultClassNames.month_grid),
        weekdays: cn("flex", defaultClassNames.weekdays),
        weekday: cn(
          "flex-1 rounded text-xs font-normal text-muted-foreground",
          defaultClassNames.weekday
        ),
        week: cn("mt-1 flex w-full", defaultClassNames.week),
        day: cn("p-0 text-center text-sm", defaultClassNames.day),
        day_button: cn(
          "rounded-lg font-normal hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
          defaultClassNames.day_button
        ),
        today: cn(
          "[&_.rdp-day_button]:text-primary",
          defaultClassNames.today
        ),
        outside: cn("text-muted-foreground opacity-50", defaultClassNames.outside),
        disabled: cn("text-muted-foreground opacity-50", defaultClassNames.disabled),
        hidden: cn("invisible", defaultClassNames.hidden),
        ...classNames,
      }}
      components={{
        DayButton: CalendarDayButton,
        ...components,
      }}
      {...props}
    />
  )
}

function CalendarDayButton({
  className,
  modifiers,
  ...props
}: React.ComponentProps<typeof DayButton>) {
  const isSelectedSingle = modifiers.selected
    && !modifiers.range_start
    && !modifiers.range_end
    && !modifiers.range_middle

  return (
    <Button
      variant="ghost"
      size="icon"
      data-selected-single={isSelectedSingle}
      data-range-start={modifiers.range_start}
      data-range-end={modifiers.range_end}
      data-range-middle={modifiers.range_middle}
      className={cn(
        "relative isolate z-10 flex aspect-square size-auto w-full min-w-(--rdp-day_button-width) flex-col gap-1 rounded-lg border-0 leading-none font-normal group-data-[focused=true]/day:border-primary group-data-[focused=true]/day:ring-[3px] group-data-[focused=true]/day:ring-primary/40 data-[selected-single=true]:bg-primary data-[selected-single=true]:text-primary-foreground data-[selected-single=true]:hover:bg-primary/80",
        className
      )}
      {...props}
    />
  )
}

export { Calendar }
