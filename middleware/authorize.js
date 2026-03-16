const authorize = (...roles) => {
  return async (req, res, next) => {
    await req.user.populate('role');
    if (!roles.includes(req.user.role.name)) {
      return res.status(403).send({ error: 'Access denied.' });
    }
    next();
  };
};

module.exports = authorize;