import { price, type Listing } from "../../lib/listing";
import type { ListingKind } from "../../lib/listing-form";
import { Area, DraftSection, Field, FieldPair, Select } from "./fields";
import { Rooms } from "./rooms";

export const detailsTitles = {
  property: "Property details",
  vehicle: "Vehicle details",
  tour: "Tour details",
};
export const termsTitles = {
  property: "Rooms and rates",
  vehicle: "Rental policies",
  tour: "Itinerary and inclusions",
};

export function ServiceFields({
  listing,
  kind,
  markChanged,
}: {
  listing: Listing | null;
  kind: ListingKind;
  markChanged: () => void;
}) {
  const stay = listing?.property;
  const car = listing?.vehicle;
  const tour = listing?.tour;
  return (
    <>
      <DraftSection id="service" number={2} title={detailsTitles[kind]}>
        {kind === "property" ? (
          <>
            <FieldPair>
              <Field
                name="property_type"
                label="Property type"
                value={stay?.property_type}
                maxLength={60}
              />
              <Field
                name="address"
                label="Property address"
                value={stay?.address}
                maxLength={500}
                hint="Visible to guests when published."
              />
            </FieldPair>
            <FieldPair>
              <Field
                name="check_in"
                label="Check-in time"
                type="time"
                value={stay?.check_in ?? "14:00"}
              />
              <Field
                name="check_out"
                label="Check-out time"
                type="time"
                value={stay?.check_out ?? "11:00"}
              />
            </FieldPair>
            <FieldPair>
              <Area
                name="cancellation_policy"
                label="Cancellation policy"
                value={stay?.cancellation_policy}
              />
              <Area
                name="house_rules"
                label="House rules"
                value={stay?.house_rules}
              />
            </FieldPair>
          </>
        ) : kind === "vehicle" ? (
          <>
            <FieldPair>
              <Field
                name="make"
                label="Make"
                value={car?.make}
                maxLength={500}
              />
              <Field
                name="model"
                label="Model"
                value={car?.model}
                maxLength={500}
              />
            </FieldPair>
            <FieldPair>
              <Field
                name="year"
                label="Year"
                type="number"
                min={1950}
                max={2100}
                value={car?.year}
              />
              <Field
                name="seats"
                label="Seats"
                type="number"
                min={1}
                max={100}
                value={car?.seats}
              />
            </FieldPair>
            <FieldPair>
              <Select
                name="transmission"
                label="Transmission"
                value={car?.transmission}
                options={["automatic", "manual"]}
              />
              <Select
                name="fuel"
                label="Fuel"
                value={car?.fuel}
                options={["petrol", "diesel", "electric", "hybrid"]}
              />
            </FieldPair>
            <FieldPair>
              <Select
                name="pricing_unit"
                label="Base pricing unit"
                value={car?.pricing_unit}
                options={["day", "hour"]}
              />
              <Field
                name="deposit"
                label="Deposit (PKR)"
                value={car ? price(car.deposit_minor).replaceAll(",", "") : "0"}
                money
              />
            </FieldPair>
          </>
        ) : (
          <>
            <FieldPair>
              <Field
                name="duration_minutes"
                label="Duration (minutes)"
                type="number"
                min={1}
                max={43200}
                value={tour?.duration_minutes}
              />
              <Field
                name="capacity"
                label="Maximum group size"
                type="number"
                min={1}
                max={500}
                value={tour?.capacity}
              />
            </FieldPair>
            <FieldPair>
              <Select
                name="departure_policy"
                label="Departure type"
                options={["shared", "private"]}
                value={tour?.departure_policy}
              />
              <Field
                name="meeting_point"
                label="Meeting point"
                maxLength={500}
                value={tour?.meeting_point}
              />
            </FieldPair>
            <Area
              name="languages"
              label="Languages"
              hint="One per line, up to 10."
              maxLength={2010}
              value={tour?.languages.join("\n")}
            />
          </>
        )}
      </DraftSection>
      <DraftSection id="terms" number={3} title={termsTitles[kind]}>
        {kind === "property" ? (
          <>
            <p>
              Give each room type a name. Set dates and available quantities in
              Inventory and pricing after saving.
            </p>
            <Rooms listing={listing} markChanged={markChanged} />
          </>
        ) : kind === "vehicle" ? (
          <>
            <Area
              name="driver_policy"
              label="Driver policy"
              maxLength={500}
              value={car?.driver_policy}
            />
            <Area
              name="insurance_policy"
              label="Insurance policy"
              maxLength={500}
              value={car?.insurance_policy}
            />
            <Area
              name="license_requirement"
              label="Licence requirements"
              maxLength={500}
              value={car?.license_requirement}
            />
          </>
        ) : (
          <>
            <Area
              name="itinerary"
              label="Itinerary steps"
              hint="One step per line, up to 50."
              maxLength={10050}
              rows={5}
              value={tour?.itinerary.join("\n")}
            />
            <FieldPair>
              <Area
                name="inclusions"
                label="Included (optional)"
                hint="One item per line."
                maxLength={6030}
                required={false}
                value={tour?.inclusions.join("\n")}
              />
              <Area
                name="exclusions"
                label="Excluded (optional)"
                hint="One item per line."
                maxLength={6030}
                required={false}
                value={tour?.exclusions.join("\n")}
              />
            </FieldPair>
            <Area
              name="requirements"
              label="Guest requirements"
              value={tour?.requirements}
            />
          </>
        )}
      </DraftSection>
    </>
  );
}
