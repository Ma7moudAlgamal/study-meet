"use client";

import {
  Field,
  FieldContent,
  FieldDescription,
  FieldLabel,
} from "@/components/ui/field";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface UTMBookingProps {
  utmBooking: boolean;
  setUtmBooking: (value: boolean) => void;
}

export default function UTMBooking({
  utmBooking,
  setUtmBooking,
}: UTMBookingProps) {
  const booking_buildings = [
    "Library",
    "Instructional Building",
    "Deerfield Hall",
    "Maanjiwe nendamowinan",
  ];

  return (
    <div>
      <Field orientation="horizontal">
        <Checkbox
          id="utm_booking_included"
          name="utm_booking_included"
          checked={utmBooking}
          onCheckedChange={setUtmBooking}
        />
        <FieldContent>
          <FieldLabel htmlFor="utm_booking_included">UTM Booking Included</FieldLabel>
          <FieldDescription>
            I have an official UTM booking where this session will be held.
          </FieldDescription>
        </FieldContent>
      </Field>
      {utmBooking && (
        <div className="mt-6 space-y-6">
          <Field>
            <FieldLabel htmlFor="booking_name">Booking Name</FieldLabel>
            <Input
              id="booking_name"
              name="booking_name"
              placeholder="Enter booking name"
              required={utmBooking}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="booking_building">Booking building</FieldLabel>
            <Select
              required={utmBooking}
              id="booking_building"
              name="booking_building"
            >
              <SelectTrigger>
                <SelectValue placeholder="Select a building" />
              </SelectTrigger>
              <SelectContent>
                {booking_buildings.map((building) => (
                  <SelectItem key={building} value={building}>
                    {building}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field>
            <FieldLabel htmlFor="booking_room">Booking room</FieldLabel>
            <Input
              id="booking_room"
              name="booking_room"
              placeholder="Enter booking room"
              required={utmBooking}
            />
          </Field>
        </div>
      )}
    </div>
  );
}
