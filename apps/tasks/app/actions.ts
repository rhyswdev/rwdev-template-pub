'use server';

import { revalidatePath } from 'next/cache';
import { gql } from '@acme/core';
import { requireSession, getHasuraClient } from '@acme/app-shell/server';
import { tasksApp } from '../lib/app';

// org_id and created_by are filled by Hasura column presets from the JWT claims,
// so the client only ever sends the title.
const ADD_TASK = gql`
  mutation AddTask($title: String!) {
    insert_task_one(object: { title: $title }) {
      id
    }
  }
`;

const SET_STATUS = gql`
  mutation SetStatus($id: uuid!, $status: String!) {
    update_task_by_pk(pk_columns: { id: $id }, _set: { status: $status }) {
      id
    }
  }
`;

export async function createTask(formData: FormData) {
  const title = String(formData.get('title') ?? '').trim();
  if (!title) return;
  const ctx = await requireSession(tasksApp);
  const client = await getHasuraClient(ctx);
  await client.request(ADD_TASK, { title });
  revalidatePath('/');
}

export async function setTaskStatus(formData: FormData) {
  const id = String(formData.get('id') ?? '');
  const status = String(formData.get('status') ?? 'todo');
  if (!id) return;
  const ctx = await requireSession(tasksApp);
  const client = await getHasuraClient(ctx);
  await client.request(SET_STATUS, { id, status });
  revalidatePath('/');
}
