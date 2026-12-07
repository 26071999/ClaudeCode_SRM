// Typed sample records for component tests. Pass only the fields a test cares about.
import type { Schemas } from "../lib/api";

const stamp = "2026-06-01T09:00:00";

export function anOrganization(over: Partial<Schemas["OrganizationOut"]> = {}): Schemas["OrganizationOut"] {
  return {
    id: 1,
    name: "Harbor Health",
    industry: "Healthcare",
    website: "harbor.example",
    notes: null,
    contact_count: 2,
    open_deal_count: 1,
    open_value: 12000,
    created_at: stamp,
    updated_at: stamp,
    ...over,
  };
}

export function aContact(over: Partial<Schemas["ContactOut"]> = {}): Schemas["ContactOut"] {
  return {
    id: 1,
    name: "Dana Lee",
    email: "dana.lee@harbor.example",
    phone: "+1 555 0100",
    job_title: "Operations Director",
    organization_id: 1,
    organization_name: "Harbor Health",
    status: "customer",
    created_at: stamp,
    updated_at: stamp,
    ...over,
  };
}

export function aDeal(over: Partial<Schemas["DealOut"]> = {}): Schemas["DealOut"] {
  return {
    id: 1,
    name: "Harbor Health rollout",
    organization_id: 1,
    organization_name: "Harbor Health",
    contact_id: 1,
    contact_name: "Dana Lee",
    stage: "proposal",
    value: 12000,
    probability: 60,
    expected_revenue: 7200,
    close_date: "2026-07-15",
    is_late: false,
    position: 0,
    created_at: stamp,
    updated_at: stamp,
    ...over,
  };
}

export function anActivity(over: Partial<Schemas["ActivityOut"]> = {}): Schemas["ActivityOut"] {
  return {
    id: 1,
    type: "call",
    description: "Talked through the proposal",
    occurred_at: "2026-06-10T10:00:00",
    follow_up_date: null,
    done: false,
    contact_id: 1,
    contact_name: "Dana Lee",
    deal_id: 1,
    deal_name: "Harbor Health rollout",
    created_at: stamp,
    updated_at: stamp,
    ...over,
  };
}

export function aTimelineItem(over: Partial<Schemas["TimelineItem"]> = {}): Schemas["TimelineItem"] {
  return {
    id: 1,
    kind: "activity",
    type: "call",
    description: "Talked through the proposal",
    occurred_at: "2026-06-10T10:00:00",
    follow_up_date: null,
    done: false,
    contact_id: 1,
    contact_name: "Dana Lee",
    deal_id: 1,
    deal_name: "Harbor Health rollout",
    from_stage: null,
    to_stage: null,
    ...over,
  };
}
