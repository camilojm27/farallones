export interface User {
    id: number;
    first_name: string;
    last_name: string;
    email: string;
}

export interface CustomField {
    id: number;
    community_id: number;
    name: string;
    slug: string;
    type: 'text' | 'textarea' | 'date' | 'number' | 'select' | 'checkbox' | 'radio';
    is_required: boolean;
    options: any;
}

export type CommunityVisibility = 'public_request' | 'private_invite';

export type CommunityRoleKey = 'owner' | 'admin' | 'moderator' | 'member' | string;

export interface CommunityViewer {
    is_member: boolean;
    is_owner: boolean;
    role_key: CommunityRoleKey | null;
    // Per-viewer action flags (added by CommunityResource). Optional so older
    // cached payloads still typecheck; treat missing as false in the UI.
    can_edit?: boolean;
    can_delete?: boolean;
    membership_verification?: 'approved' | 'pending_verification' | 'rejected' | null;
    pending_join_request?: { id: number; status: string } | null;
    can_review_requests?: boolean;
    can_verify_members?: boolean;
    can_manage_members?: boolean;
    can_ban_members?: boolean;
    can_remove_members?: boolean;
    can_manage_invites?: boolean;
    can_revoke_invites?: boolean;
    can_manage_field_requirements?: boolean;
    can_unban_members?: boolean;
    can_create_events?: boolean;
    can_manage_permissions?: boolean;
    can_transfer_ownership?: boolean;
}

export interface Community {
    id: number;
    owner_user_id?: number;
    owner_id?: number;
    name: string;
    slug: string;
    description: string;
    visibility: CommunityVisibility;
    cover_image_url?: string | null;
    /** Public landing URL; null when the backend says it is not shareable. */
    share_url: string | null;
    avatar_url?: string | null;
    member_count?: number;
    settings?: Record<string, unknown>;
    viewer?: CommunityViewer;

    // Legacy/optional fields retained for backwards compatibility with the
    // old tabs/communities screens. Not used by the (community) group.
    verified?: boolean;
    logo?: string;
    banner?: string;
    NIT?: string;
    legal_representative?: string;
    address?: string;
    phone_number?: string;
    email?: string;
    website?: string;
    custom_fields?: CustomField[];
    events?: CommunityEvent[];
    is_member?: boolean;
    is_owner?: boolean;
}

export interface CommunityEvent {
    id: number;
    slug: string;
    title: string;
    description: string | null;
    cover_image_url: string | null;
    community?: { id: number; slug: string; name: string } | null;
    creator_id: number;
    mode: 'in_person' | 'virtual' | 'hybrid';
    location: {
        name: string | null;
        address: string | null;
        lat: number | null;
        lng: number | null;
    };
    virtual_url: string | null;
    /** FARA-75 — how hard the outing is; null when the organizer did not say. */
    difficulty?: EventDifficulty | null;
    /** FARA-75 — what to bring, free text. */
    equipment?: string | null;
    starts_at: string;
    ends_at: string | null;
    timezone: string | null;
    visibility: string;
    status: string;
    viewer?: { is_creator: boolean; can_edit: boolean; can_register: boolean; can_publish?: boolean; can_cancel?: boolean; can_delete?: boolean; can_review_approvals?: boolean; can_verify_attendees?: boolean };
}

export interface CommunityMember {
    id: number;
    community_id: number;
    user_id: number;
    role_key: CommunityRoleKey;
    status: 'active' | 'left' | 'removed' | 'banned' | string;
    verification_status: 'approved' | 'pending_verification' | 'rejected' | string;
    joined_at: string | null;
    user: {
        id: number;
        first_name: string;
        last_name: string;
        username: string;
        email: string;
        country_code: string | null;
    } | null;
}

// Legacy alias used by older screens
export type Event = CommunityEvent;

export type EventAttendeeStatus = 'going' | 'maybe' | 'not_going' | 'pending_approval' | 'waitlist' | 'rejected' | 'cancelled_by_user';
export type VerificationStatus = 'approved' | 'pending_verification' | 'rejected' | null;

/**
 * Detailed attendee row: contact details and the frozen `extra_data`
 * snapshot. Only reviewers (`viewer.can_see_attendee_details`) get it from
 * the roster; approve/reject/register also return it.
 */
export interface EventAttendee {
    id: number;
    event_id?: number;
    user_id?: number;
    user: {
        id: number;
        first_name: string;
        last_name: string;
        username: string;
        email?: string;
        phone_number?: string | null;
        country_code?: string | null;
    } | null;
    status: EventAttendeeStatus;
    verification_status: VerificationStatus;
    review_note?: string | null;
    extra_data?: Record<string, unknown>;
}

/**
 * Public roster row for viewers without `viewer.can_see_attendee_details`:
 * confirmed `going` / `maybe` attendees only, first name + last initial.
 */
export interface PublicEventAttendee {
    id: number;
    status: Extract<EventAttendeeStatus, 'going' | 'maybe'>;
    user: {
        id: number;
        first_name: string;
        last_initial: string | null;
    } | null;
}

export type EventMode = 'in_person' | 'virtual' | 'hybrid';
export type EventDifficulty = 'easy' | 'moderate' | 'hard';
export const EVENT_DIFFICULTIES: readonly EventDifficulty[] = ['easy', 'moderate', 'hard'];
export type EventVisibility =
    | 'members_only'
    | 'public_with_community_membership'
    | 'public_open';
export type EventRegistrationPolicy = 'auto' | 'requires_approval';

export interface EventDetail extends CommunityEvent {
    /** Public landing URL; null for drafts and anything private. */
    share_url: string | null;
    /** `ends_at` is in the past; ended events never accept registrations. */
    has_ended: boolean;
    capacity: number | null;
    attendee_count: number;
    requires_transport: boolean;
    registration_policy?: EventRegistrationPolicy;
    auto_invite_to_community_on_register?: boolean;
    allow_plus_ones?: boolean;
    allow_waitlist?: boolean;
    /** People waiting for a seat. */
    waitlist_count?: number;
    viewer?: {
        is_creator: boolean;
        can_edit: boolean;
        can_review_approvals?: boolean;
        can_verify_attendees?: boolean;
        can_publish?: boolean;
        can_cancel?: boolean;
        can_delete?: boolean;
        can_register: boolean;
        can_see_attendee_details?: boolean;
    };
    registration?: {
        id: number;
        status: EventAttendeeStatus;
        verification_status: VerificationStatus;
        review_note?: string | null;
        /** 1 is next in line; null unless the viewer is on the waitlist. */
        waitlist_position?: number | null;
    } | null;
}

/**
 * Payload for create/update of an event. All flags optional so the same shape
 * works for PATCH; the create flow always sends the required fields.
 */
export interface EventFormPayload {
    title: string;
    description?: string | null;
    cover_key?: string | null;
    mode: EventMode;
    location_name?: string | null;
    location_address?: string | null;
    location_lat?: number | null;
    location_lng?: number | null;
    virtual_url?: string | null;
    difficulty?: EventDifficulty | null;
    equipment?: string | null;
    starts_at: string;
    ends_at: string;
    timezone?: string | null;
    visibility?: EventVisibility;
    registration_policy?: EventRegistrationPolicy;
    auto_invite_to_community_on_register?: boolean;
    capacity?: number | null;
    requires_transport?: boolean;
    allow_plus_ones?: boolean;
    allow_waitlist?: boolean;
}

// --------------------------------------------------------------------------
// Community admin: invites + join requests (FARA-14)
// --------------------------------------------------------------------------

export interface CommunityInvite {
    id: number;
    community_id: number;
    code: string;
    max_uses: number | null;
    uses_count: number;
    expires_at: string | null;
    revoked_at: string | null;
    role_on_join: CommunityRoleKey;
    invited_email: string | null;
    created_at: string;
}

export interface CreateInvitePayload {
    role_on_join?: CommunityRoleKey;
    max_uses?: number | null;
    expires_at?: string | null;
    invited_email?: string | null;
}

export interface InvitePreview {
    community: {
        slug: string;
        name: string;
        description: string | null;
        avatar_url: string | null;
        cover_image_url: string | null;
    };
    role_on_join: CommunityRoleKey;
    expires_at: string | null;
    /** FARA-68 — definitions only (no one's values): what joining will ask for. */
    field_requirements: Pick<RegistrationRequirement, 'type' | 'field_key' | 'custom_field_id' | 'label' | 'is_required' | 'verification_level' | 'data_type'>[];
}

/** FARA-68 — machine-readable reasons on 403/409 from invite consume / join form. */
export type InviteErrorCode = 'already_member' | 'invite_exhausted' | 'invite_not_for_you';

export interface InviteConsumeResult {
    community: { id: number; slug: string; name: string };
    role_key: CommunityRoleKey;
    verification_status: string;
}

export interface JoinRequest {
    id: number;
    community_id: number;
    user_id: number;
    status: 'pending' | 'approved' | 'rejected' | 'cancelled' | string;
    message: string | null;
    extra_data: Record<string, unknown>;
    source: string | null;
    review_note: string | null;
    created_at: string;
    /** Who is asking; only the review queue includes it. */
    user?: { id: number; first_name: string; last_name: string } | null;
}

// --------------------------------------------------------------------------
// Community member verification queue (FARA-8)
// --------------------------------------------------------------------------

export interface PendingVerificationDoc {
    id: number;
    country_code: string;
    document_type: string;
    document_number: string;
    is_primary: boolean;
    verified_at: string | null;
    verification_source: string | null;
}

export interface PendingVerification {
    membership: CommunityMember;
    org_verified_data: {
        global: { field_key: string; value: unknown }[];
        identity_documents: PendingVerificationDoc[];
    };
}

export interface VerifyApprovePayload {
    verified_document_ids?: number[];
    review_note?: string | null;
}

export interface CommunityJoinFormResponse {
    community: {
        slug: string;
        name: string;
        description: string | null;
        visibility: CommunityVisibility;
    };
    field_requirements: RegistrationRequirement[];
}

export interface CommunityJoinRequestPayload {
    message?: string | null;
    extra_data?: Record<string, unknown>;
    source?: string | null;
    /** FARA-66 — "notify me about new events", applied when the request is approved. */
    news_opt_in?: boolean;
}

// --------------------------------------------------------------------------
// Transport (FARA-22 / FARA-23)
// --------------------------------------------------------------------------

export type SeatStatus = 'requested' | 'confirmed' | 'cancelled';

export interface EventVehicleSeatInfo {
    id: number;
    status: SeatStatus;
    passenger?: {
        id: number | null;
        first_name: string | null;
        last_name: string | null;
    };
}

export interface EventVehicleOffer {
    id: number;
    event_id: number;
    seats_offered: number;
    seats_occupied: number;
    seats_confirmed: number;
    seats_available: number;
    is_full: boolean;
    pickup_location: string | null;
    pickup_time: string | null;
    notes: string | null;
    requires_approval: boolean;
    is_active: boolean;
    is_mine: boolean;
    driver: { id: number | null; first_name: string | null };
    my_seat: { id: number; status: SeatStatus } | null;
    // Only present when the viewer may see vehicle details (driver, organizer,
    // or a confirmed passenger of this offer).
    vehicle?: {
        id: number;
        plate: string;
        color: string | null;
        vehicle_type: string;
        capacity: number;
        make: string | null;
        model: string | null;
        year: number | null;
    };
    // Only present for managers (driver / organizer).
    seats?: EventVehicleSeatInfo[];
}

export interface OfferSeatPayload {
    vehicle_id: number;
    seats_offered: number;
    pickup_location?: string | null;
    pickup_time?: string | null;
    notes?: string | null;
    requires_approval?: boolean;
}

export type FieldVerificationLevel = 'self_declared' | 'org_verified' | 'system_verified';

export type ProfileFieldDataType =
    | 'string'
    | 'text'
    | 'enum'
    | 'date'
    | 'phone'
    | 'json'
    | 'number'
    | 'boolean'
    | 'identity_document'
    | 'country'
    | 'select'
    | 'radio'
    | 'checkbox'
    | 'textarea';

export interface Country {
    code: string;
    name: string;
    dial_code: string;
}

export interface RegistrationRequirement {
    type: 'global' | 'custom';
    field_key: string | null;
    custom_field_id: number | null;
    custom_field_slug?: string | null;
    label: string;
    is_required: boolean;
    verification_level: FieldVerificationLevel;
    display_order: number;
    constraints: Record<string, unknown>;
    source?: string | null;
    data_type?: ProfileFieldDataType | string | null;
    options?: string[] | null;
    is_pii?: boolean;
    validation_rules?: Record<string, unknown>;
    already_satisfied: boolean;
    current_value?: unknown;
}

export interface RegistrationFormResponse {
    event_id: number;
    event_slug: string;
    requirements: RegistrationRequirement[];
    capacity_status: {
        current: number;
        max: number | null;
        would_be_waitlist: boolean;
    };
}

export interface RegisterForEventPayload {
    extra_data: Record<string, unknown>;
}

export interface RegisterForEventResponse {
    id: number;
    event_id: number;
    user_id: number;
    status: EventAttendeeStatus;
    verification_status: VerificationStatus;
    is_community_member_at_register: boolean;
    extra_data: Record<string, unknown>;
    registered_at: string | null;
}

export interface UpdateAttendancePayload {
    /** `cancelled_by_user` also withdraws from the waitlist or a pending approval. */
    status: 'maybe' | 'not_going' | 'going' | 'cancelled_by_user';
}

/** FARA-66 — what the viewer can review in one community (counts > 0 only). */
export interface PendingReview {
    community: { id: number; slug: string; name: string };
    join_requests: number;
    event_registrations: number;
    member_verifications: number;
}

export interface FeedResponse {
    communities: Community[];
    upcoming_events: EventDetail[];
    discover: EventDetail[];
    pending_reviews?: PendingReview[];
}

export type FieldRequirementScope = 'community' | 'event';

export interface FieldRequirement {
    id: number;
    type: 'global' | 'custom';
    field_key: string | null;
    custom_field_id: number | null;
    is_required: boolean;
    verification_level: FieldVerificationLevel;
    display_order: number;
    constraints: Record<string, unknown>;
    created_at?: string;
    updated_at?: string;
}

export interface FieldRequirementPayload {
    field_key?: string | null;
    custom_field_id?: number | null;
    is_required?: boolean;
    verification_level?: FieldVerificationLevel;
    display_order?: number;
    constraints?: Record<string, unknown>;
}

export interface ProfileFieldDefinition {
    field_key: string;
    data_type: ProfileFieldDataType | string;
    validation_rules: Record<string, unknown>;
    is_pii: boolean;
    countries: string[] | null;
    i18n_label_key: string;
}

export interface ProfileDataResponse {
    data: Record<string, unknown>;
    definitions: ProfileFieldDefinition[];
}

export interface IdentityDocument {
    id: number;
    user_id: number;
    country_code: string;
    document_type: string;
    document_number: string;
    is_primary: boolean;
    verified_at?: string | null;
    created_at?: string;
    updated_at?: string;
}

export type VehicleType = 'car' | 'motorcycle' | 'van' | 'suv' | 'pickup';

export interface UserVehicle {
    id: number;
    user_id: number;
    plate: string;
    color: string | null;
    vehicle_type: VehicleType | string;
    capacity: number;
    make: string | null;
    model: string | null;
    year: number | null;
    notes: string | null;
    created_at?: string;
    updated_at?: string;
}

/** FARA-26 — what an inbox entry opens in the app. */
export interface NotificationResourceRef {
    type: 'community' | 'community_admin' | 'event' | 'event_transport' | 'invite' | string;
    id: number;
    slug: string;
}

/** FARA-26 — one entry of the user's inbox. Title and body come rendered from the backend catalog. */
export interface AppNotification {
    id: string;
    type: string;
    version: number;
    resource: NotificationResourceRef | null;
    title: string;
    body: string;
    read_at: string | null;
    created_at: string;
}

export interface NotificationPage {
    data: AppNotification[];
    meta: {
        next_cursor: string | null;
        unread_count: number;
    };
}

/** FARA-26 — categories the user can mute per channel. The inbox always keeps history. */
export type NotificationCategory = 'requests' | 'reminders' | 'transport' | 'event_changes' | 'community_news' | 'organizer';

export interface NotificationChannels {
    push: boolean;
    email?: boolean;
}

export interface CommunityNewsPreference {
    id: number;
    slug: string;
    name: string;
    news: boolean;
}

export interface NotificationPreferences {
    categories: Record<NotificationCategory, NotificationChannels>;
    communities: CommunityNewsPreference[];
}

export interface NotificationPreferencesUpdate {
    categories?: Partial<Record<NotificationCategory, Partial<NotificationChannels>>>;
    communities?: { id: number; news: boolean }[];
}

/**
 * FARA-73 — one confirmed attendee in the trail pack. Health data is the
 * registration's `extra_data` snapshot, never the live profile.
 */
export interface TrailAttendee {
    attendee_id: number;
    user_id: number;
    first_name: string | null;
    last_name: string | null;
    phone_number: string | null;
    country_code: string | null;
    blood_type: string | null;
    allergies: string[];
    health_coverage: string | null;
    emergency_contact: { name: string | null; phone: string | null; relationship: string | null } | null;
    attended: boolean | null;
    attendance_marked_at: string | null;
}

/** FARA-73 — what `GET /events/{slug}/trail-pack` returns; kept only on the phone. */
export interface TrailPack {
    event: { id: number; slug: string; title: string; starts_at: string; ends_at: string; timezone: string | null };
    generated_at: string;
    /** The phone deletes the pack after this moment (ends_at + 24 h). */
    delete_after: string;
    attendees: TrailAttendee[];
}

/** One roll-call mark as `PUT /events/{slug}/attendance` takes it. */
export interface AttendanceMarkPayload {
    attendee_id: number;
    attended: boolean | null;
    marked_at: string;
}
