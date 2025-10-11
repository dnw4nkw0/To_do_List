"""
Test Runner
===========
This script provides a convenient way to run the backend test suite
using pytest. It can be extended to include different test configurations
or reporting options.
"""

import pytest
import sys

if __name__ == "__main__":
    """
    Run the pytest test suite.
    Exits with the appropriate status code.
    """
    print("🚀 Running backend test suite...")
    # Run pytest and capture the exit code
    exit_code = pytest.main(["-v", "app/tests/"])
    
    if exit_code == 0:
        print("✅ All tests passed!")
    else:
        print(f"❌ Tests failed with exit code: {exit_code}")
        
    # Exit with the same code as pytest
    sys.exit(exit_code)

