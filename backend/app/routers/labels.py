"""
Labels Router
=============
Handles all label-related endpoints including:
- Create, Read, Update, Delete operations for custom labels
- Label management for task categorization
- Task count tracking per label
"""

from fastapi import APIRouter, HTTPException, status, Depends, Request
from datetime import datetime, timezone
from bson import ObjectId
from typing import List

# Import database functions
from app.database import (
    get_labels_collection,
    get_todos_collection
)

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
    request: Request = None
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
        labels_collection = get_labels_collection()
        
        # Sanitize inputs
        label_name = sanitize_string_input(label.name, max_length=50)
        label_color = sanitize_string_input(label.color, max_length=7)
        label_description = sanitize_string_input(label.description, max_length=200) if label.description else None
        
        # Check if label name already exists for this user
        existing_label = labels_collection.find_one({
            "user_id": str(current_user.id),
            "name": label_name.lower()
        })
        
        if existing_label:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Label '{label_name}' already exists"
            )
        
        # Create label document
        label_doc = {
            "user_id": str(current_user.id),
            "name": label_name,
            "color": label_color,
            "description": label_description,
            "created_at": datetime.now(timezone.utc),
            "updated_at": datetime.now(timezone.utc)
        }
        
        # Insert into database
        result = labels_collection.insert_one(label_doc)
        
        # Log label creation
        log_data_access(
            user_id=str(current_user.id),
            resource_type="label",
            action="create",
            resource_id=str(result.inserted_id),
            ip_address=client_ip
        )
        
        # Return response
        label_doc["id"] = str(result.inserted_id)
        del label_doc["_id"]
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
            detail=sanitize_error_message(e, show_details=False)
        )


@router.get(
    "",
    response_model=List[LabelResponse],
    summary="Get All Labels"
)
async def get_labels_endpoint(
    current_user = Depends(get_current_active_user)
):
    """
    Get all labels for the current user
    
    Returns list of labels with task counts showing how many
    tasks are using each label.
    """
    try:
        labels_collection = get_labels_collection()
        todos_collection = get_todos_collection()
        
        # Get all labels for user
        labels = list(labels_collection.find({
            "user_id": str(current_user.id)
        }).sort("created_at", -1))
        
        # Add task counts for each label
        result = []
        for label in labels:
            label["id"] = str(label["_id"])
            del label["_id"]
            
            # Count tasks using this label
            task_count = todos_collection.count_documents({
                "user_id": str(current_user.id),
                "label_ids": label["id"]
            })
            label["task_count"] = task_count
            
            result.append(LabelResponse(**label))
        
        return result
        
    except Exception as e:
        print(f"Error getting labels: {e}")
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
    current_user = Depends(get_current_active_user)
):
    """
    Get a specific label by ID
    """
    try:
        labels_collection = get_labels_collection()
        todos_collection = get_todos_collection()
        
        # Sanitize and validate label_id
        label_id_sanitized = sanitize_object_id(label_id)
        
        try:
            object_id = ObjectId(label_id_sanitized)
        except Exception:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid label ID format"
            )
        
        # Find label
        label = labels_collection.find_one({"_id": object_id})
        
        if not label:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Label with id {label_id} not found"
            )
        
        # Verify ownership
        if label["user_id"] != str(current_user.id):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied"
            )
        
        # Add task count
        label["id"] = str(label["_id"])
        del label["_id"]
        
        task_count = todos_collection.count_documents({
            "user_id": str(current_user.id),
            "label_ids": label["id"]
        })
        label["task_count"] = task_count
        
        return LabelResponse(**label)
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error getting label: {e}")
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
    request: Request = None
):
    """
    Update an existing label
    
    All fields are optional - only provide fields to update.
    """
    client_ip = get_client_ip(request) if request else None
    
    try:
        labels_collection = get_labels_collection()
        
        # Sanitize and validate label_id
        label_id_sanitized = sanitize_object_id(label_id)
        
        try:
            object_id = ObjectId(label_id_sanitized)
        except Exception:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid label ID format"
            )
        
        # Find existing label
        existing_label = labels_collection.find_one({"_id": object_id})
        
        if not existing_label:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Label with id {label_id} not found"
            )
        
        # Verify ownership
        if existing_label["user_id"] != str(current_user.id):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied"
            )
        
        # Build update data
        update_data = {}
        for k, v in label_update.dict().items():
            if v is not None:
                if k == "name":
                    # Check if new name conflicts with existing label
                    new_name = sanitize_string_input(v, max_length=50)
                    if new_name.lower() != existing_label["name"].lower():
                        conflict = labels_collection.find_one({
                            "user_id": str(current_user.id),
                            "name": new_name.lower(),
                            "_id": {"$ne": object_id}
                        })
                        if conflict:
                            raise HTTPException(
                                status_code=status.HTTP_400_BAD_REQUEST,
                                detail=f"Label '{new_name}' already exists"
                            )
                    update_data[k] = new_name
                elif k == "color":
                    update_data[k] = sanitize_string_input(v, max_length=7)
                elif k == "description":
                    update_data[k] = sanitize_string_input(v, max_length=200)
        
        if not update_data:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="No fields to update"
            )
        
        # Add updated timestamp
        update_data["updated_at"] = datetime.now(timezone.utc)
        
        # Update in database
        result = labels_collection.update_one(
            {"_id": object_id},
            {"$set": update_data}
        )
        
        if result.matched_count == 0:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Label not found"
            )
        
        # Log update
        log_data_access(
            user_id=str(current_user.id),
            resource_type="label",
            action="update",
            resource_id=label_id_sanitized,
            ip_address=client_ip
        )
        
        # Fetch and return updated label
        updated_label = labels_collection.find_one({"_id": object_id})
        updated_label["id"] = str(updated_label["_id"])
        del updated_label["_id"]
        
        # Add task count
        todos_collection = get_todos_collection()
        task_count = todos_collection.count_documents({
            "user_id": str(current_user.id),
            "label_ids": updated_label["id"]
        })
        updated_label["task_count"] = task_count
        
        return LabelResponse(**updated_label)
        
    except HTTPException:
        raise
    except Exception as e:
        log_security_event(
            event_type="label_update_error",
            user_id=str(current_user.id),
            resource_id=label_id_sanitized,
            status="failure",
            ip_address=client_ip,
            details={"error": str(e)[:200]}
        )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=sanitize_error_message(e, show_details=False)
        )


@router.delete(
    "/{label_id}",
    status_code=status.HTTP_200_OK,
    summary="Delete Label"
)
async def delete_label(
    label_id: str,
    current_user = Depends(get_current_active_user)
):
    """
    Delete a label
    
    Note: This does not delete tasks using the label, it only removes
    the label from the user's label list. Tasks referencing this label
    will need to be updated separately.
    """
    try:
        labels_collection = get_labels_collection()
        
        # Sanitize and validate label_id
        label_id_sanitized = sanitize_object_id(label_id)
        
        try:
            object_id = ObjectId(label_id_sanitized)
        except Exception:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid label ID format"
            )
        
        # Find existing label
        existing_label = labels_collection.find_one({"_id": object_id})
        
        if not existing_label:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Label with id {label_id} not found"
            )
        
        # Verify ownership
        require_resource_ownership(existing_label["user_id"], current_user)
        
        # Delete from database
        result = labels_collection.delete_one({"_id": object_id})
        
        if result.deleted_count == 0:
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
        print(f"Error deleting label: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error deleting label: {str(e)}"
        )

