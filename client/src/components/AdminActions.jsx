import React from 'react';
import {Pencil,Trash2} from 'lucide-react';
export default function AdminActions({onEdit,onDelete,busy=false,deleteLabel='Delete'}) {
 return <div className="admin-record-actions">{onEdit&&<button type="button" className="btn btn-outline admin-action" disabled={busy} onClick={onEdit}><Pencil size={16}/> Edit</button>}<button type="button" className="btn btn-outline admin-action admin-danger" disabled={busy} onClick={onDelete}><Trash2 size={16}/> {deleteLabel}</button></div>;
}
