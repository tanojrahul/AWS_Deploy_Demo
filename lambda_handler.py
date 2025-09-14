import json
import awsgi
from app import app

def handler(event, context):
    """AWS Lambda handler function that wraps the Flask application."""
    return awsgi.response(app, event, context)
