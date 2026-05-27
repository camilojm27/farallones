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
    mode: 'in_person' | 'online' | 'hybrid';
    location: {
        name: string | null;
        address: string | null;
        lat: number | null;
        lng: number | null;
    };
    virtual_url: string | null;
    starts_at: string;
    ends_at: string | null;
    timezone: string | null;
    visibility: string;
    status: string;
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
