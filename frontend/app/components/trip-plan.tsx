import { Form, Link } from "react-router";
import { WorkspacePager } from "./workspace-pager";
import type { WorkspacePages } from "../lib/workspace-pages";
import type { components } from "../api/schema";
import { serviceLabel } from "../lib/listing";
import { localTime } from "../lib/local-time";
import { Arrow } from "./brand";
import { ServiceMark } from "./booking-rows";
import panorama from "../assets/karakoram.svg";

export function TripPlan({
  workspace,
  csrf,
  pages,
}: {
  workspace: components["schemas"]["Workspace"];
  csrf: string;
  pages: WorkspacePages;
}) {
  const { trips, favorites } = workspace;
  return (
    <>
      <section className="itinerary">
        <div className="section-heading">
          <h2>Upcoming trips</h2>
          <Link to="/bookings" className="text-link">
            All bookings <Arrow />
          </Link>
        </div>
        {trips.length ? (
          <div className="trip-board">
            {trips.map((trip) => (
              <article key={trip.id} className="trip-stub">
                <div className="stub-title">
                  <ServiceMark kind={trip.kind} />
                  <div>
                    <p>{serviceLabel(trip.kind)} · Confirmed</p>
                    <h3>{trip.title}</h3>
                  </div>
                </div>
                <dl>
                  <div>
                    <dt>Start</dt>
                    <dd>
                      <time dateTime={trip.service_start}>
                        {localTime(trip.service_start)}
                      </time>
                    </dd>
                  </div>
                  <div>
                    <dt>End</dt>
                    <dd>
                      <time dateTime={trip.service_end}>
                        {localTime(trip.service_end)}
                      </time>
                    </dd>
                  </div>
                </dl>
                <div className="stub-actions">
                  <Link to={`/bookings/${trip.id}`} className="text-link">
                    View booking <Arrow />
                  </Link>
                  <Link
                    className="text-link"
                    to={`/bookings/${trip.id}/voucher`}
                    aria-label={"Voucher for " + trip.title}
                  >
                    Voucher
                  </Link>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="planning-banner">
            <img src={panorama} alt="" width="1000" height="420" />
            <div>
              <h3>Plan your next trip</h3>
              <p>
                Confirmed stays, vehicles and tours will appear here, in travel
                order.
              </p>
              <Link to="/catalog" className="action">
                Explore Pakistan <Arrow />
              </Link>
            </div>
          </div>
        )}
      </section>
      <section className="favorites" id="favorites" tabIndex={-1}>
        <div className="section-heading">
          <h2>Saved favorites</h2>
          <Link className="text-link" to="/catalog">
            Explore listings <Arrow />
          </Link>
        </div>
        {favorites.length ? (
          <div className="saved-places">
            {favorites.map((favorite) => (
              <article className="account-card saved-place" key={favorite.id}>
                {favorite.available && favorite.image_id && (
                  <img
                    src={`/api/v1/media/${favorite.image_id}?variant=thumbnail`}
                    height="86"
                    width="100"
                    alt=""
                    loading="lazy"
                  />
                )}
                <div>
                  {favorite.available ? (
                    <>
                      <p>
                        {serviceLabel(favorite.kind)}
                        {favorite.city && " · " + favorite.city}
                      </p>
                      <h3>
                        <Link to={`/listings/${favorite.id}`}>
                          {favorite.title}
                        </Link>
                      </h3>
                    </>
                  ) : (
                    <h3>{favorite.title}</h3>
                  )}
                  <Form method="post" preventScrollReset>
                    <input type="hidden" name="intent" value="remove" />
                    <input type="hidden" name="csrf" value={csrf} />
                    <input type="hidden" name="listing" value={favorite.id} />
                    <button
                      aria-label={`Remove ${favorite.title} from favorites`}
                    >
                      Remove
                    </button>
                  </Form>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="account-card">
            {pages.favorites ? (
              <p>
                No older listings here. Return to your newest saved listings.
              </p>
            ) : (
              <p>
                No saved listings yet. Open a listing and choose “Guest reviews
                and favorites” to save it here.
              </p>
            )}
          </div>
        )}
        <WorkspacePager
          list="favorites"
          pages={pages}
          next={workspace.next_favorites}
        />
      </section>
    </>
  );
}
