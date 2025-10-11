"""
Labels Router
=============
Handles all label-related endpoints including:
- Create, Read, Update, Delete operations for custom labels
- Label management for task categorization
- Task count tracking per label
"""

import logging
from fastapi import APIRouter, HTTPException, status, Depends, Request
from datetime import datetime, timezone
from bson import ObjectId
from typing import List

# Import database functions
from app.database import get_database
from pymongo.database import Database

# Import CRUD operations
from app.crud import labels as crud_labels

# Import models
from app.models import (
    LabelCreate,
    LabelUpdate,
    LabelResponse
)

# Import auth utilities
from app.auth import (
    get_current_active_user,
    require_resource_ownership
)

# Import security utilities
from app.security_utils import (
    sanitize_string_input,
    sanitize_object_id,
    sanitize_error_message,
    log_security_event,
    log_data_access,
    get_client_ip
)

router = APIRouter(prefix="/api/labels", tags=["Labels"])

# Configure logger
logger = logging.getLogger(__name__)


# ============================================================================
# LABEL ENDPOINTS
# ============================================================================

@router.post(
    "",
    response_model=LabelResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create New Label"
)
async def create_label(
    label: LabelCreate,
    current_user = Depends(get_current_active_user),
    request: Request = None,
    db: Database = Depends(get_database)
):
    """
    Create a new custom label for task categorization
    
    Labels allow users to create custom priority/category tags like:
    - Work, Personal, Gym, Shopping, etc.
    - Each label has a custom color for visual distinction
    
    Each user can have unique labels with custom colors.
    Label names must be unique per user.
    """
    client_ip = get_client_ip(request) if request else None
    
    try:
        # Sanitize inputs
        label.name = sanitize_string_input(label.name, max_length=50)
        label.color = sanitize_string_input(label.color, max_length=7)
        if label.description:
            label.description = sanitize_string_input(label.description, max_length=200)

        # Check if label name already exists for this user
        existing_label = crud_labels.get_label_by_name(db, str(current_user.id), label.name)
        
        if existing_label:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Label '{label.name}' already exists"
            )
        
        label_doc = crud_labels.create_label(db, label, str(current_user.id))
        
        # Log label creation
        log_data_access(
            user_id=str(current_user.id),
            resource_type="label",
            action="create",
            resource_id=str(label_doc["_id"]),
            ip_address=client_ip
        )
        
        # Return response
        label_doc["id"] = str(label_doc["_id"])
        label_doc["task_count"] = 0
        
        return LabelResponse(**label_doc)
        
    except HTTPException:
        raise
    except Exception as e:
        log_security_event(
            event_type="label_create_error",
            user_id=str(current_user.id),
            status="failure",
            ip_address=client_ip,
            details={"error": str(e)[:200]}
        )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=sanitize_error_message(str(e), expose_details=False)
        )


@router.get(
    "",
    response_model=List[LabelResponse],
    summary="Get All Labels"
)
async def get_labels_endpoint(
    current_user = Depends(get_current_active_user),
    db: Database = Depends(get_database)
):
    """
    Get all labels for the current user
    
    Returns list of labels with task counts showing how many
    tasks are using each label.
    """
    try:
        labels = crud_labels.get_labels_by_user(db, str(current_user.id))
        
        # Add task counts for each label
        result = []
        for label in labels:
            label["id"] = str(label["_id"])
            
            # Count tasks using this label
            task_count = crud_labels.count_tasks_with_label(db, str(current_user.id), label["id"])
            label["task_count"] = task_count
            
            result.append(LabelResponse(**label))
        
        return result
        
    except Exception as e:
        logger.error(f"Error getting labels: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error retrieving labels: {str(e)}"
        )


@router.get(
    "/{label_id}",
    response_model=LabelResponse,
    summary="Get Label by ID"
)
async def get_label(
    label_id: str,
    current_user = Depends(get_current_active_user),
    db: Database = Depends(get_database)
):
    """
    Get a specific label by ID
    """
    try:
        label = crud_labels.get_label_by_id(db, label_id)
        
        if not label:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Label with id {label_id} not found"
            )
        
        # Verify ownership
        require_resource_ownership(label["user_id"], current_user)
        
        # Add task count
        label["id"] = str(label["_id"])
        
        task_count = crud_labels.count_tasks_with_label(db, str(current_user.id), label["id"])
        label["task_count"] = task_count
        
        return LabelResponse(**label)
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting label: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error retrieving label: {str(e)}"
        )


@router.put(
    "/{label_id}",
    response_model=LabelResponse,
    summary="Update Label"
)
async def update_label(
    label_id: str,
    label_update: LabelUpdate,
    current_user = Depends(get_current_active_user),
    request: Request = None,
    db: Database = Depends(get_database)
):
    """
    Update an existing label
    
    All fields are optional - only provide fields to update.
    """
    client_ip = get_client_ip(request) if request else None
    
    try:
        existing_label = crud_labels.get_label_by_id(db, label_id)
        
        if not existing_label:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Label with id {label_id} not found"
            )
        
        # Verify ownership
        require_resource_ownership(existing_label["user_id"], current_user)
        
        # Build update data
        update_data = {}
        update_dict = label_update.model_dump(exclude_unset=True)

        if "name" in update_dict:
            new_name = sanitize_string_input(update_dict["name"], max_length=50)
            if new_name.lower() != existing_label["name"].lower():
                conflict = crud_labels.get_label_by_name(db, str(current_user.id), new_name)
                if conflict and str(conflict["_id"]) != label_id:
                    raise HTTPException(
                        status_code=status.HTTP_400_BAD_REQUEST,
                        detail=f"Label '{new_name}' already exists"
                    )
            update_data["name"] = new_name

        if "color" in update_dict:
            update_data["color"] = sanitize_string_input(update_dict["color"], max_length=7)
        if "description" in update_dict:
            update_data["description"] = sanitize_string_input(update_dict["description"], max_length=200)

        if not update_data:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="No fields to update"
            )
        
        matched_count = crud_labels.update_label(db, label_id, update_data)
        
        if matched_count == 0:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Label not found"
            )
        
        # Log update
        log_data_access(
            user_id=str(current_user.id),
            resource_type="label",
            action="update",
            resource_id=label_id,
            ip_address=client_ip
        )
        
        # Fetch and return updated label
        updated_label = crud_labels.get_label_by_id(db, label_id)
        if updated_label:
            updated_label["id"] = str(updated_label["_id"])
            task_count = crud_labels.count_tasks_with_label(db, str(current_user.id), updated_label["id"])
            updated_label["task_count"] = task_count
            return LabelResponse(**updated_label)
        
        raise HTTPException(status_code=500, detail="Could not retrieve updated label")
        
    except HTTPException:
        raise
    except Exception as e:
        log_security_event(
            event_type="label_update_error",
            user_id=str(current_user.id),
            resource_id=label_id,
            status="failure",
            ip_address=client_ip,
            details={"error": str(e)[:200]}
        )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=sanitize_error_message(str(e), expose_details=False)
        )


@router.delete(
    "/{label_id}",
    status_code=status.HTTP_200_OK,
    summary="Delete Label"
)
async def delete_label(
    label_id: str,
    current_user = Depends(get_current_active_user),
    db: Database = Depends(get_database)
):
    """
    Delete a label
    
    Note: This does not delete tasks using the label, it only removes
    the label from the user's label list. Tasks referencing this label
    will need to be updated separately.
    """
    try:
        existing_label = crud_labels.get_label_by_id(db, label_id)
        
        if not existing_label:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Label with id {label_id} not found"
            )
        
        # Verify ownership
        require_resource_ownership(existing_label["user_id"], current_user)
        
        deleted_count = crud_labels.delete_label_by_id(db, label_id)
        
        if deleted_count == 0:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Label with id {label_id} not found"
            )
        
        return {
            "message": "Label deleted successfully",
            "deleted_id": label_id
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error deleting label: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error deleting label: {str(e)}"
        )

