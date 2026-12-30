import { useRef, useState } from "react";
import { price, type Listing } from "../../lib/listing";
import { Field, FieldPair } from "./fields";

const emptyRoom = {
  id: null,
  name: "",
  capacity: 2,
  units: 1,
  beds: "",
  rate_minor: "0",
};

export function Rooms({
  listing,
  markChanged,
}: {
  listing: Listing | null;
  markChanged: () => void;
}) {
  const [rooms, setRooms] = useState(() =>
    (listing?.property?.rooms ?? [emptyRoom]).map((r, i) => ({
      ...r,
      key: r.id ?? "new-" + i,
    })),
  );
  const next = useRef(rooms.length);
  function change(focus: string) {
    markChanged();
    requestAnimationFrame(() => document.getElementsByName(focus)[0]?.focus());
  }
  return (
    <div className="draft-rooms">
      <input type="hidden" name="room_count" value={rooms.length} />
      {rooms.map((r, i) => (
        <fieldset key={r.key} className="draft-room">
          <legend>Room type {i + 1}</legend>
          <input type="hidden" name={`room_${i}_id`} value={r.id ?? ""} />
          <FieldPair>
            <Field
              name={`room_${i}_name`}
              label="Room name"
              maxLength={100}
              value={r.name}
            />
            <Field
              name={`room_${i}_beds`}
              label="Bed configuration"
              maxLength={200}
              value={r.beds}
            />
          </FieldPair>
          <div className="draft-capacity">
            <Field
              name={`room_${i}_capacity`}
              label="Guests per room"
              type="number"
              min={1}
              max={100}
              value={r.capacity}
            />
            <Field
              name={`room_${i}_units`}
              label="Number of rooms"
              type="number"
              min={1}
              max={1000}
              value={r.units}
            />
            <Field
              name={`room_${i}_rate`}
              label="Room base rate (PKR)"
              money
              value={price(r.rate_minor).replaceAll(",", "")}
            />
          </div>
          {rooms.length > 1 && (
            <button
              className="draft-remove"
              type="button"
              onClick={() => {
                setRooms(rooms.filter((_, index) => index !== i));
                change(`room_${Math.min(i, rooms.length - 2)}_name`);
              }}
            >
              Remove room type {i + 1}
            </button>
          )}
        </fieldset>
      ))}
      {rooms.length < 30 && (
        <button
          type="button"
          className="action secondary"
          onClick={() => {
            setRooms([
              ...rooms,
              { ...emptyRoom, key: "new-" + next.current++ },
            ]);
            change(`room_${rooms.length}_name`);
          }}
        >
          Add room type
        </button>
      )}
    </div>
  );
}
